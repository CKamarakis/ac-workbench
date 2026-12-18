// Docs page template (kit-docs design D4; spec: living-docs "Docs page build"). Pure: renderPage(model) -> one
// self-contained HTML string. Look: the three-panel docs style the user chose (.impeccable/mocks/decision/canon-v2.html).
// Every source string goes through esc(); the page script only moves and shows existing nodes. Zero dependencies.
// Two tabs (change-reports D5-D7): Capabilities (the docs) and Reports; a reports-only page has the Reports tab alone.
import { COUNTED, JUDGED } from './report-format.mjs';

/** The meta tag that records which archive the page was built from; docs.mjs reads it back to tell a stale page. */
export const PAGE_MARK = 'kit-docs-archive';

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/** Requirement text: escaped first, then paragraphs, `- ` lists, **bold** and `code`. Nothing else is interpreted. */
export function inlineMd(text) {
  // Code spans first, so ** inside backticks stays literal.
  const inline = s => String(s).split(/(`[^`]+`)/).map(part => (/^`[^`]+`$/.test(part)
    ? `<code>${esc(part.slice(1, -1))}</code>`
    : esc(part).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'))).join('');
  const out = [];
  for (const block of String(text ?? '').replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    let para = [], items = null;
    const flushP = () => { if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`); para = []; };
    const flushL = () => { if (items) out.push(`<ul>${items.map(i => `<li>${inline(i)}</li>`).join('')}</ul>`); items = null; };
    for (const line of block.split('\n')) {
      const m = /^\s*[-*]\s+(.*)$/.exec(line);
      if (m) { flushP(); (items ??= []).push(m[1].trim()); }
      // An indented line continues the current list item.
      else if (line.trim()) { if (items && /^\s+/.test(line)) items[items.length - 1] += ` ${line.trim()}`; else { flushL(); para.push(line.trim()); } }
    }
    flushP(); flushL();
  }
  return out.join('');
}
const slugId = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9/-]+/g, '-');

/** Tree order, shared by the build (default order) and the page script (re-sorting). Missing dates always sort last. */
export function compareNodes(key, dir) {
  return (a, b) => {
    const va = key === 'name' ? a.name : a[key], vb = key === 'name' ? b.name : b[key];
    if (!va && !vb) return 0;
    if (!va) return 1;
    if (!vb) return -1;
    const c = key === 'name' ? va.localeCompare(vb, 'en') : (va < vb ? -1 : va > vb ? 1 : 0);
    return (dir === 'desc' ? -c : c) || a.name.localeCompare(b.name, 'en');
  };
}
const sortTree = nodes => [...nodes].map(n => ({ ...n, children: sortTree(n.children ?? []) }))
  .sort(compareNodes('updated', 'desc'));

const CSS = `
:root{color-scheme:light dark;--bg:#fff;--nav:#f5f6f8;--line:#e1e5eb;--ink:#1f2430;--mute:#5b6271;--accent:#1d4ed8;--accent-soft:#e6eefc;
--aside:#eef2f8;--row:#f6f8fb;--und-bg:#fff4d6;--und-line:#e9c46a;--und-ink:#6b4100;--warn:#9a3412}
@media (prefers-color-scheme:dark){:root{--bg:#14171c;--nav:#1a1e25;--line:#2b313b;--ink:#e6e8ec;--mute:#a6aebb;--accent:#93b4ff;--accent-soft:#22304d;
--aside:#1a2130;--row:#1d222b;--und-bg:#3a2e10;--und-line:#7a5d1c;--und-ink:#ffdf99;--warn:#fdba74}}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{font:16px/1.6 system-ui,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg)}
.view{display:none}.view.on{display:block}
.view.caps.on{display:grid;grid-template-columns:290px 1fr;min-height:100vh}
.top{display:flex;align-items:flex-end;gap:28px;padding:0 24px;border-bottom:1px solid var(--line);background:var(--nav)}
.top .brand{font-weight:700;font-size:16px;margin:0;padding:12px 0}
.top .brand a{color:var(--ink);text-decoration:none}
.sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.tabs{display:flex;gap:4px}
.tabs a{display:block;padding:12px 14px 10px;border-bottom:2px solid transparent;color:var(--mute);text-decoration:none;font-size:15px}
.tabs a:hover{color:var(--ink)}
.tabs a[aria-current=page]{color:var(--ink);border-color:var(--accent);font-weight:600}
.tabs .n{font-size:12px;color:var(--mute);margin-left:6px;font-weight:400;font-variant-numeric:tabular-nums}
.search{display:block;width:calc(100% - 10px);margin:0 0 12px 10px;font:inherit;font-size:14px;padding:6px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)}
nav .nm{display:flex;flex-direction:column;min-width:0;line-height:1.3}
nav .nm small{font-size:12px;color:var(--mute);font-weight:400}
.specname{font-size:13px;color:var(--mute);margin:-4px 0 12px;font-family:ui-monospace,Consolas,monospace}
.lead{font-size:18px;line-height:1.5;margin:0 0 12px}
.lead p{margin:0 0 8px}
.ih{font-size:15px;margin:16px 0 4px}
.reports{max-width:920px;margin:0 auto;padding:32px 48px 64px}
.rbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:16px 0 10px}
.rbar input{flex:1 1 260px;font:inherit;font-size:15px;padding:7px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
.chip{display:inline-block;padding:1px 10px;border-radius:999px;font-size:12px;border:1px solid var(--accent-soft);background:var(--accent-soft);color:var(--accent);white-space:nowrap}
.chip.counted{border-color:var(--accent)}
.chip.judged{background:transparent;border:1px dashed var(--mute);color:var(--ink)}
button.chip{font:inherit;font-size:13px;cursor:pointer;background:var(--bg);color:var(--ink);border-color:var(--line);padding:3px 12px}
button.chip:hover{border-color:var(--accent)}
button.chip[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--bg)}
.legend{font-size:13px;color:var(--mute);margin:0 0 8px}
.report{border:1px solid var(--line);border-radius:10px;padding:18px 20px;margin-top:16px;scroll-margin-top:16px}
.rhead{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}
.rhead h3 a{color:var(--ink);text-decoration:none}
.rhead h3 a:hover{text-decoration:underline}
.meta{font-size:13px;color:var(--mute);margin:0}
.mode{display:inline-flex;border:1px solid var(--line);border-radius:6px;overflow:hidden;flex:none}
.mode button{font:inherit;font-size:13px;background:none;border:0;padding:3px 12px;color:var(--mute);cursor:pointer}
.mode button[aria-pressed=true]{background:var(--accent-soft);color:var(--ink);font-weight:600;box-shadow:inset 0 0 0 1px var(--accent)}
.mode button+button{border-left:1px solid var(--line)}
.mode button:hover{color:var(--ink)}
.rbar .mode button{padding:6px 12px}
.rlead{margin:4px 0 12px}
.rlead p{margin:0 0 6px}
.tablewrap{overflow-x:auto}
.report pre{background:var(--row);border-radius:6px;padding:8px 12px;margin:0 0 6px;overflow-x:auto}
.report pre code{background:none;padding:0}
.report .sub{font-size:14px;margin:10px 0 4px}
@media (pointer:coarse){button.chip,.mode button{min-height:40px}}
.report dl{margin:0;display:grid;grid-template-columns:160px minmax(0,1fr);gap:8px 16px}
.report dt{font-size:14px;color:var(--mute);padding-top:2px}
.report dd{margin:0}
.report dd p{margin:0 0 6px}
.report dd ul{margin:0 0 6px;padding-left:18px}
.report .know{background:var(--und-bg);color:var(--und-ink);border-radius:6px;padding:8px 12px}
.detail{display:none;margin-top:16px;border-top:1px solid var(--line);padding-top:4px}
.report.detailed .detail{display:block}
.detail h4{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin:16px 0 6px}
.detail p{margin:0 0 6px}
.report table{border-collapse:collapse;width:100%;font-size:14px}
.report th,.report td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--line);vertical-align:top}
.report th{color:var(--mute);font-weight:500}
.caplinks{display:flex;flex-wrap:wrap;gap:4px 14px}
::selection{background:var(--accent-soft)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
a{color:var(--accent);text-underline-offset:3px}
nav{background:var(--nav);border-right:1px solid var(--line);padding:22px 14px;position:sticky;top:0;height:100vh;overflow-y:auto}
nav h1{font-size:17px;margin:0 0 2px 10px}
nav .built{font-size:13px;color:var(--mute);margin:0 0 14px 10px}
.sort{display:flex;gap:6px;margin:0 0 16px 10px;align-items:center;font-size:13px}
.sort label{color:var(--mute)}
.sort select,.sort button{font:inherit;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:3px 8px;cursor:pointer}
.grp{font-size:12px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);margin:16px 0 4px 10px}
nav ul{list-style:none;margin:0;padding:0}
nav ul ul{padding-left:16px}
nav a{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 10px;border-radius:6px;font-size:14px;color:var(--ink);text-decoration:none}
nav a:hover{background:var(--accent-soft)}
nav a[aria-current=page]{background:var(--accent-soft);color:var(--accent);font-weight:600}
nav summary{display:flex;align-items:center;gap:8px;padding:5px 10px;border-radius:6px;font-size:14px;font-weight:600;cursor:pointer;list-style:none}
nav summary::-webkit-details-marker{display:none}
nav summary::before{content:"";width:6px;height:6px;border-right:1.5px solid var(--mute);border-bottom:1.5px solid var(--mute);transform:rotate(-45deg);transition:transform .15s ease-out;flex:none}
nav details[open]>summary::before{transform:rotate(45deg)}
nav summary:hover{background:var(--accent-soft)}
nav summary a{padding:0;display:inline;font-weight:600}
nav summary .badge{margin-left:auto}
.req ul{margin:4px 0 8px;padding-left:20px}
.req p{margin:0 0 6px}
code{font:13px ui-monospace,Consolas,monospace;background:var(--row);border-radius:4px;padding:1px 4px}
.badge{background:var(--und-bg);color:var(--und-ink);border:1px solid var(--und-line);border-radius:999px;padding:0 7px;font-size:12px;font-weight:600}
.page{display:none;grid-template-columns:minmax(0,1fr) 360px;min-height:100vh}
.page.on{display:grid}
.page.wide{grid-template-columns:minmax(0,1fr)}
.main{padding:32px 48px 64px;max-width:860px}
.crumb{font-size:13px;color:var(--mute)}
h2{font-size:28px;line-height:1.2;margin:4px 0 8px}
h3{font-size:18px;margin:0 0 4px}
.purpose{color:var(--mute);margin:0 0 16px}
.how{background:var(--row);border-radius:8px;padding:12px 16px;margin:0 0 8px}
.how b{display:block;font-size:14px;margin-bottom:2px}
.req{border:1px solid var(--line);border-radius:10px;padding:18px 20px;margin-top:20px}
.req>p{margin:0 0 6px}
.changed{font-size:13px;color:var(--mute)}
.stories{list-style:none;margin:12px 0 0;padding:0}
.story{padding:12px 0 4px;border-top:1px solid var(--line)}
.story-t{font-size:14px;font-weight:600;margin-bottom:6px;display:flex;gap:8px;align-items:center}
.story-n{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-size:12px;font-variant-numeric:tabular-nums}
.row{display:grid;grid-template-columns:72px 1fr;background:var(--row);padding:3px 12px}
.row:first-of-type{border-radius:6px 6px 0 0}.row:last-child{border-radius:0 0 6px 6px}
.kw{font-size:12px;font-weight:700;color:var(--accent);line-height:1.9;letter-spacing:.03em}
.warn{color:var(--warn);font-size:14px;margin:8px 0}
aside{background:var(--aside);border-left:1px solid var(--line);padding:30px 24px;font-size:15px}
aside .sh{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin:0 0 6px}
aside section{margin-bottom:24px}
aside p{margin:0 0 10px}
aside .for{font-size:13px;font-weight:600;margin:0}
.und{background:var(--und-bg);border:1px solid var(--und-line);color:var(--und-ink);border-radius:8px;padding:8px 12px;margin:0 0 8px;font-size:15px}
.und small{display:block;font-size:13px}
.looks{margin-top:24px}.looks .from{color:var(--muted,#666);margin:0 0 8px;font-size:.9em}
.pics{display:flex;flex-wrap:wrap;gap:16px}.pics figure{margin:0;flex:1 1 260px;max-width:100%}
.pics img{display:block;width:auto;max-width:100%;max-height:480px;height:auto;border:1px solid var(--line);border-radius:8px}
.pics figcaption{font-size:.85em;color:var(--muted,#666);margin-top:4px}.looks .older{font-size:.9em;margin-top:10px}
.history{margin-top:32px}
.history ol{padding-left:18px}
.history li{margin-bottom:6px}
.card{border:1px solid var(--line);border-radius:10px;padding:16px 20px;margin-top:16px}
.card.replaced{opacity:.75}
.card dl{margin:8px 0 0;display:grid;grid-template-columns:150px 1fr;gap:4px 16px}
.card dt{font-size:14px;font-weight:600;color:var(--mute)}
.card dd{margin:0}
.tag{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:0 8px;color:var(--mute);margin-left:6px;font-weight:500}
.tool{display:grid;grid-template-columns:180px 1fr;gap:4px 16px;padding:10px 0;border-top:1px solid var(--line)}
.tool .pk{font-size:13px;color:var(--mute);font-family:ui-monospace,Consolas,monospace}
.tool.dev{font-size:14px;color:var(--mute)}
.empty{color:var(--mute)}
@media (max-width:1100px){.page.on{grid-template-columns:minmax(0,1fr)}aside{border-left:0;border-top:1px solid var(--line)}}
@media (max-width:760px){.view.caps.on{grid-template-columns:1fr}nav{position:static;height:auto}.main,.reports{padding:24px 16px 48px}
.top{gap:12px;padding:0 16px;flex-wrap:wrap}.report dl{grid-template-columns:1fr;gap:2px}.report dd{margin-bottom:8px}.rhead{flex-direction:column}}
`;

// Page script: hash navigation, tabs, tree sorting, search and filters. Moves and shows existing nodes only; never
// writes markup. Search reads the lower-cased data-text the build wrote (change-reports D6).
const SCRIPT = (cmp) => `
(function(){
var compareNodes=${cmp};
var caps=document.querySelector('.view[data-view="caps"]'),cat='';
function setView(v){
  var vs=document.querySelectorAll('.view');for(var i=0;i<vs.length;i++)vs[i].classList.toggle('on',vs[i].getAttribute('data-view')===v);
  var ts=document.querySelectorAll('.tabs a');for(var j=0;j<ts.length;j++){if(ts[j].getAttribute('data-tab')===v)ts[j].setAttribute('aria-current','page');else ts[j].removeAttribute('aria-current');}
}
function applyReports(keepUrl){
  var qi=document.getElementById('rq'),raw=qi?qi.value.trim():'',q=raw.toLowerCase(),list=document.querySelectorAll('[data-report]'),shown=0;
  for(var i=0;i<list.length;i++){
    var el=list[i],hit=(!q||el.getAttribute('data-text').indexOf(q)>=0)&&(!cat||('|'+el.getAttribute('data-cats')+'|').indexOf('|'+cat+'|')>=0);el.hidden=!hit;
    if(!hit)continue;shown++;
    // A match only in the detailed sections opens them, so what matched is on screen.
    if(q&&el.getAttribute('data-text-short').indexOf(q)<0&&el.querySelector('[data-m]'))setMode(el,'detailed');
  }
  var none=document.getElementById('rnone');if(none)none.hidden=!list.length||shown>0;
  var count=document.getElementById('rcount');if(count)count.textContent=(q||cat?shown+' of ':'')+list.length+' report'+(list.length===1?'':'s')+(q||cat?' shown':'');
  // The search and filter live in the address, so a link or a reload shows the same list.
  if(!keepUrl){var s=[];if(cat)s.push('cat='+encodeURIComponent(cat));if(raw)s.push('q='+encodeURIComponent(raw));try{history.replaceState(null,'','#reports'+(s.length?'?'+s.join('&'):''));}catch(e){}}
}
function setCat(c,keepUrl){cat=c;var bs=document.querySelectorAll('[data-cat]');for(var i=0;i<bs.length;i++)bs[i].setAttribute('aria-pressed',bs[i].getAttribute('data-cat')===c?'true':'false');applyReports(keepUrl);}
function setMode(card,m){if(!card)return;card.classList.toggle('detailed',m==='detailed');var bs=card.querySelectorAll('[data-m]');for(var i=0;i<bs.length;i++)bs[i].setAttribute('aria-pressed',bs[i].getAttribute('data-m')===m?'true':'false');}
// After following a link: on a narrow screen the list sits above the page, so go to the page itself, and move the
// keyboard focus to the new heading so a screen reader says where you are.
function land(el,heading,moved){
  if(el&&moved&&(el.hasAttribute('data-report')||window.innerWidth<=760))el.scrollIntoView();else window.scrollTo(0,0);
  if(moved&&heading&&heading.focus){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
}
function show(e){
  var raw=location.hash.slice(1),h,moved=!!e||!!raw;
  try{h=decodeURIComponent(raw)}catch(e){h=raw}
  if(!caps||h==='reports'||h.indexOf('reports?')===0||h.indexOf('report/')===0){
    setView('reports');
    if(h.indexOf('reports?')===0){
      var ps=h.slice(8).split('&'),qv='',cv='';
      for(var n=0;n<ps.length;n++){var kv=ps[n].split('=');if(kv[0]==='q')qv=kv.slice(1).join('=');if(kv[0]==='cat')cv=kv.slice(1).join('=');}
      var qin=document.getElementById('rq');if(qin)qin.value=qv;setCat(cv,true);
    }
    var t=h.indexOf('report/')===0?h.slice(7):null,el=null,rs=document.querySelectorAll('[data-report]');
    for(var r=0;r<rs.length;r++)if(rs[r].getAttribute('data-report')===t)el=rs[r];
    // A linked report is always shown, even when the search or a filter had hidden it.
    if(el&&el.hidden){var q=document.getElementById('rq');if(q)q.value='';setCat('',true);}
    land(el,el?el.querySelector('h3'):document.querySelector('.reports h2'),!!e||!!el);
    return;
  }
  setView('caps');
  h=h||'overview';
  // Spec pages live under spec/ so a spec named tools, foundations or overview can't collide with those views.
  var view=h.indexOf('foundations/')===0?'foundations':h.indexOf('spec/')===0?'spec:'+h.slice(5):h;
  var pages=document.querySelectorAll('.page'),found=false;
  for(var i=0;i<pages.length;i++){var on=pages[i].getAttribute('data-page')===view;pages[i].classList.toggle('on',on);if(on)found=true;}
  if(!found){document.querySelector('.page[data-page="overview"]').classList.add('on');view='overview';}
  var links=document.querySelectorAll('nav a[href]');
  for(var j=0;j<links.length;j++){if(links[j].getAttribute('href')==='#'+(view.indexOf('spec:')===0?'spec/'+view.slice(5):view)){links[j].setAttribute('aria-current','page');for(var p=links[j].parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;}else links[j].removeAttribute('aria-current');}
  if(h.indexOf('foundations/')===0){var cards=document.querySelectorAll('[data-card]');var t=h.slice(12),hit=null;for(var k=0;k<cards.length;k++){var c=cards[k].getAttribute('data-card');if(c===t){hit=cards[k];break}if(!hit&&c.slice(-('/'+t).length)==='/'+t)hit=cards[k]}if(hit)hit.scrollIntoView();}
  else{var pg=document.querySelector('.page.on');land(pg,pg?pg.querySelector('h2'):null,moved);}
}
function sort(){
  var key=document.getElementById('sort-by').value,btn=document.getElementById('sort-dir'),dir=btn.getAttribute('data-dir');
  btn.textContent=key==='name'?(dir==='desc'?'Z\\u2013A':'A\\u2013Z'):(dir==='desc'?'Newest first':'Oldest first');
  var lists=document.querySelectorAll('nav ul[data-tree]');
  for(var i=0;i<lists.length;i++){
    var items=Array.prototype.slice.call(lists[i].children);
    var data=items.map(function(li){return{li:li,name:li.getAttribute('data-name'),created:li.getAttribute('data-created'),updated:li.getAttribute('data-updated')};});
    data.sort(compareNodes(key,dir)).forEach(function(d){lists[i].appendChild(d.li);});
  }
}
// Capabilities search: a tree item stays when its own text matches or an item inside it does (children first).
function capSearch(){
  var q=this.value.trim().toLowerCase(),items=document.querySelectorAll('nav li[data-text]');
  for(var i=items.length-1;i>=0;i--){var li=items[i];li.hidden=!(!q||li.getAttribute('data-text').indexOf(q)>=0||li.querySelector('li[data-text]:not([hidden])'));}
  var left=document.querySelectorAll('nav li[data-text]:not([hidden])').length;
  var none=document.getElementById('cnone');if(none)none.hidden=!q||left>0;
  var count=document.getElementById('ccount');if(count)count.textContent=q?left+' match'+(left===1?'':'es'):'';
}
// "/" jumps to the search of the tab you're on, as on most docs sites.
document.addEventListener('keydown',function(e){
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey)return;
  var t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;
  var on=document.querySelector('.view.on'),box=on?on.querySelector('input[type=search]'):null;
  if(box){e.preventDefault();box.focus();}
});
document.addEventListener('click',function(e){
  var b=e.target.closest?e.target.closest('button'):null;if(!b)return;
  if(b.hasAttribute('data-cat'))setCat(b.getAttribute('data-cat'));
  else if(b.hasAttribute('data-m'))setMode(b.closest('[data-report]'),b.getAttribute('data-m'));
  else if(b.hasAttribute('data-all')){var cs=document.querySelectorAll('[data-report]');for(var i=0;i<cs.length;i++)if(cs[i].querySelector('[data-m]'))setMode(cs[i],b.getAttribute('data-all'));}
});
var rq=document.getElementById('rq');if(rq)rq.addEventListener('input',function(){applyReports();});
var cq=document.getElementById('cq');if(cq)cq.addEventListener('input',capSearch);
if(caps){
document.getElementById('sort-by').addEventListener('change',sort);
document.getElementById('sort-dir').addEventListener('click',function(){this.setAttribute('data-dir',this.getAttribute('data-dir')==='desc'?'asc':'desc');sort();});
}
window.addEventListener('hashchange',show);show();
})();`;

const dateAttr = d => esc(d ?? '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** What the Capabilities search matches (spec: living-docs "Search on each tab"): name, title, intro, requirement names. */
const nodeText = (n, pg) => [n.name, n.title, n.path, pg?.intro?.short, pg?.intro?.when, pg?.intro?.points, ...(pg?.requirements ?? []).map(r => r.name)]
  .filter(Boolean).join(' ').replace(/\s+/g, ' ').toLowerCase();

function treeItems(nodes, pages = {}) {
  return nodes.map(n => {
    const kids = n.children?.length ? `<ul data-tree>${treeItems(n.children, pages)}</ul>` : '';
    const attrs = `data-path="${esc(n.path)}" data-name="${esc((n.title ?? n.name).toLowerCase())}" data-created="${dateAttr(n.created)}" data-updated="${dateAttr(n.updated)}" data-text="${esc(nodeText(n, pages[n.path]))}"`;
    const badge = n.undecided ? ` <span class="badge" title="${n.undecided} undecided">${n.undecided}</span>` : '';
    // A capability with a plain title shows it, with the spec name under it (change-reports D8).
    const label = n.title ? `<span class="nm">${esc(n.title)}<small>${esc(n.path)}</small></span>` : esc(n.name);
    // A product opens and closes; its own spec (if any) is a link inside the summary.
    if (kids) return `<li class="prod" ${attrs}><details open><summary>${n.hasSpec ? `<a href="#spec/${esc(n.path)}">${label}</a>` : label}${badge}</summary>${kids}</details></li>`;
    return `<li ${attrs}><a href="#spec/${esc(n.path)}">${label}${badge}</a></li>`;
  }).join('');
}

// Note text: `code` spans render as code (rc-fixes), the rest is escaped and [[card]] links become links.
const linkCards = text => String(text).split(/(`[^`]+`)/).map(part => (/^`[^`]+`$/.test(part)
  ? `<code>${esc(part.slice(1, -1))}</code>`
  : esc(part).replace(/\[\[([^\]]+)\]\]/g, (_, s) => `<a href="#foundations/${slugId(s)}">${s}</a>`))).join('');
const changeLabel = u => `${u.archived ? 'archived change ' : ''}${esc(u.change)}`;
const undItem = u => `<div class="und">${esc(u.text)}<small>${changeLabel(u)} · ${u.status === 'later' ? 'put off' : 'open'} since ${esc(u.date)}</small></div>`;

function story(sc, i) {
  const rows = sc.rows.map(r => `<div class="row"><span class="kw">${esc(r.kw)}</span><span>${esc(r.text)}</span></div>`).join('');
  return `<li class="story"><div class="story-t"><span class="story-n">${i + 1}</span>${esc(sc.name)}</div>${rows}</li>`;
}

/** How it looks (spec: living-docs "Pictures per feature"): the newest kept pictures, each opening full size, and the
 *  older ones as links. Nothing at all when the feature has none. */
function looks(pics) {
  if (!pics) return '';
  const fig = f => `<figure><a href="${esc(f.src)}" target="_blank" title="Open full size"><img src="${esc(f.src)}" alt="${esc(f.name)}" loading="lazy"></a><figcaption>${esc(f.name)}</figcaption></figure>`;
  const when = c => `${esc(c.change)}${c.date ? ` · ${esc(c.date)}` : ''}`;
  const older = pics.older.length ? `<p class="older">Earlier: ${pics.older.map(c => `${when(c)} (${c.files.map(f => `<a href="${esc(f.src)}" target="_blank">${esc(f.name)}</a>`).join(', ')})`).join('; ')}</p>` : '';
  return `<section class="looks"><h3 class="ih">How it looks</h3><p class="from">From ${when(pics.newest)}</p><div class="pics">${pics.newest.files.slice(0, 3).map(fig).join('')}</div>${pics.newest.files.length > 3 ? `<p class="older">Also: ${pics.newest.files.slice(3).map(f => `<a href="${esc(f.src)}" target="_blank">${esc(f.name)}</a>`).join(', ')}</p>` : ''}${older}</section>`;
}

function subPage(p, path) {
  const reqs = p.requirements.map(r => `<article class="req"><h3>${esc(r.name)}</h3>${r.text ? inlineMd(r.text) : ''}${r.change ? `<div class="changed">Changed by ${esc(r.change.change)}${r.change.date ? ` · ${esc(r.change.date)}` : ''}</div>` : ''}${r.scenarios.length ? `<ol class="stories">${r.scenarios.map(story).join('')}</ol>` : ''}</article>`).join('');
  const why = p.requirements.filter(r => r.why?.length).map(r => `<p class="for">${esc(r.name)}</p>${r.why.map(w => `<p>${linkCards(w.text)}</p>`).join('')}`).join('');
  const orphan = p.orphanWhy?.length ? `<section><h3 class="sh">Notes without a requirement</h3>${p.orphanWhy.map(o => `<p class="for">${esc(o.requirement)}</p><p>${linkCards(o.text)}</p>`).join('')}</section>` : '';
  const last = p.history?.[0];
  // A history entry links to its change's report when one was kept (change-reports D7).
  const histName = h => (h.report ? `<a href="#report/${esc(h.report)}">${esc(h.change)}</a>` : esc(h.change));
  const history = p.history?.length ? `<section class="history"><h3>History</h3><ol>${p.history.map(h => `<li><b>${histName(h)}</b>${h.report ? '<span class="tag">report</span>' : ''}${h.date ? ` · ${esc(h.date)}` : ''}${h.why ? ` — ${esc(h.why)}` : ''}</li>`).join('')}</ol></section>` : '';
  // First-time-reader intro, above How it works and the requirements (spec: living-docs "Capability intro").
  const intro = p.intro ?? {};
  return `<section class="page" data-page="spec:${esc(path)}"><div class="main">
${p.crumb.length > 1 ? `<div class="crumb">${p.crumb.map(esc).join(' › ')}</div>` : ''}<h2>${esc(p.title)}</h2>${p.specName ? `<p class="specname">${esc(p.specName)}</p>` : ''}${p.purpose && !intro.short ? `<p class="purpose">${esc(p.purpose)}</p>` : ''}
${intro.short ? `<div class="lead">${inlineMd(intro.short)}</div>` : ''}${intro.when ? `<h3 class="ih">You use it when</h3>${inlineMd(intro.when)}` : ''}
${p.warnings.map(w => `<p class="warn">${esc(w)}</p>`).join('')}${p.how ? `<div class="how"><b>How it works, roughly</b>${linkCards(p.how)}</div>` : ''}
${intro.points ? `<h3 class="ih">Key points</h3>${inlineMd(intro.points)}` : ''}
${looks(p.pictures)}${reqs || '<p class="empty">No requirements yet.</p>'}${history}</div>
<aside>${p.undecided.length ? `<section><h3 class="sh">Undecided</h3>${p.undecided.map(undItem).join('')}</section>` : ''}
${why ? `<section><h3 class="sh">Why</h3>${why}</section>` : ''}${orphan}
${last ? `<section><h3 class="sh">Changed by</h3><p>${esc(last.change)}${last.date ? ` · ${esc(last.date)}` : ''}</p></section>` : ''}
${p.prd ? `<section><h3 class="sh">From PRD</h3><p>${esc(p.prd.title)} · ${esc(p.prd.status)}<br><small>${esc(p.prd.path)}</small></p></section>` : ''}</aside></section>`;
}

function cardsPage(cards) {
  const body = cards.length ? cards.map(c => `<article class="card${c.status === 'replaced' ? ' replaced' : ''}" data-card="${esc(slugId(c.product ? `${c.product}/${c.slug}` : c.slug))}">
<h3>${esc(c.title)}<span class="tag">${c.product ? esc(c.product) : 'app-wide'}</span>${c.status === 'replaced' ? '<span class="tag">replaced</span>' : ''}</h3>
${c.status === 'replaced' && c.replacedBy ? `<p>Replaced by <a href="#foundations/${esc(slugId(c.replacedBy))}">${esc(c.replacedBy)}</a></p>` : ''}
<dl>${Object.entries(c.sections).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${linkCards(v)}</dd>`).join('')}</dl></article>`).join('') : '<p class="empty">No foundation cards yet.</p>';
  return `<section class="page wide" data-page="foundations"><div class="main"><h2>Foundations</h2><p class="purpose">Technical choices that shape more than one sub-feature, in plain language.</p>${body}</div></section>`;
}

function toolsPage(tools, note) {
  const body = tools ? (tools.length ? tools.map(g => `<h3 style="margin-top:24px">${esc(g.group)}</h3>${g.tools.map(t => `<div class="tool${t.dev ? ' dev' : ''}"><div><b>${esc(t.name)}</b>${t.dev ? '<span class="tag">dev</span>' : ''}<div class="pk">${t.packages.map(esc).join(', ')}</div></div><div>${esc(t.purpose)}${t.usedBy ? `<div class="changed">Used by ${esc(t.usedBy)}</div>` : ''}${t.addedBy ? `<div class="changed">Added by ${esc(t.addedBy)}</div>` : ''}</div></div>`).join('')}`).join('') : '<p class="empty">No tools inventory yet.</p>') : `<p class="empty">${esc(note ?? 'No package.json in this project.')}</p>`;
  return `<section class="page wide" data-page="tools"><div class="main"><h2>Tools</h2><p class="purpose">What the project depends on, grouped by purpose.</p>${body}</div></section>`;
}

function overview(m) {
  const all = Object.entries(m.undecidedByChange ?? {}).flatMap(([, list]) => list);
  const pageUnd = Object.entries(m.pages).flatMap(([p, pg]) => pg.undecided.map(u => ({ ...u, path: p })));
  const count = all.length + pageUnd.length;
  const list = pageUnd.map(u => `<div class="und"><a href="#spec/${esc(u.path)}">${esc(m.pages[u.path].title)}</a>: ${esc(u.text)}<small>${changeLabel(u)} · since ${esc(u.date)}</small></div>`).join('')
    + all.map(undItem).join('');
  return `<section class="page wide" data-page="overview"><div class="main"><h2>${esc(m.title)}</h2>
${m.empty ? '<p class="purpose">No specs yet. Behaviors appear here once a change is archived.</p>' : `<p class="purpose">${plural(Object.keys(m.pages).length, 'sub-feature')}. Pick one on the left.</p>`}
${m.warnings.map(w => `<p class="warn">${esc(w)}</p>`).join('')}
<h3 style="margin-top:28px">Undecided${count ? ` (${count})` : ''}</h3>${count ? list : '<p class="empty">Nothing undecided.</p>'}
${m.noSpecChanges?.length ? `<section class="history"><h3>Other archived changes</h3><ol>${m.noSpecChanges.map(h => `<li><b>${esc(h.change)}</b>${h.date ? ` · ${esc(h.date)}` : ''} · no spec changes${h.why ? ` — ${esc(h.why)}` : ''}${h.pictures?.length ? ` · pictures: ${h.pictures.map(f => `<a href="${esc(f.src)}" target="_blank">${esc(f.name)}</a>`).join(', ')}` : ''}</li>`).join('')}</ol></section>` : ''}</div></section>`;
}

// ---------- Reports tab (spec: living-docs "Reports tab", "Search on each tab", "Reports and capabilities linked both ways") ----------

const tableHtml = t => `<div class="tablewrap"><table><thead><tr>${t.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const partHtml = p => (p.type === 'table' ? tableHtml(p) : p.type === 'code' ? `<pre><code>${esc(p.text)}</code></pre>` : p.type === 'heading' ? `<h5 class="sub">${esc(p.text)}</h5>` : inlineMd(p.text));
/** A section's text, tables and code in file order (older parsed models without `parts` fall back to text + table). */
function sectionBody(s) {
  const parts = s.parts ?? [...(s.text ? [{ type: 'text', text: s.text }] : []), ...(s.table ? [{ type: 'table', ...s.table }] : [])];
  return parts.length ? parts.map(partHtml).join('') : '<p class="empty">None recorded.</p>';
}
const partWords = s => (s.parts ?? []).flatMap(p => (p.type === 'table' ? [...p.headers, ...p.rows.flat()] : [p.text]));
const words = list => list.filter(Boolean).join(' ').replace(/\s+/g, ' ').toLowerCase();
const plainCount = (c, n) => `${n} requirement${n === 1 ? '' : 's'} ${{ Added: 'added', Changed: 'changed', Removed: 'removed', Renamed: 'renamed' }[c]}`;

/**
 * One report card. Known sections keep their file order, the detailed ones behind the switch. Text before the first
 * section shows above them, and a heading the page doesn't know always shows in the short view (a hand edit is
 * never hidden). The card is keyed by its folder, so two changes with the same name never share a link.
 */
function reportCard(r, pages) {
  const counted = r.categories.filter(c => COUNTED.includes(c)), judged = r.categories.filter(c => !COUNTED.includes(c));
  const chips = [...counted.map(c => `<span class="chip counted"${r.counts?.[c] ? ` title="${esc(plainCount(c, r.counts[c]))}"` : ''}>${esc(c)}${r.counts?.[c] ? ` <b>${r.counts[c]}</b>` : ''}</span>`), ...judged.map(c => `<span class="chip judged">${esc(c)}</span>`)].join('');
  // A capability shows its plain title and links to its page in the Capabilities tab (pages null: reports-only page).
  const capTitle = p => pages?.[p]?.title || p;
  const caps = r.capabilities.map(p => (pages?.[p] ? `<a href="#spec/${esc(p)}" title="${esc(p)}">${esc(capTitle(p))}</a>` : `<code>${esc(p)}</code>`)).join('');
  const lead = [], short = [], detail = [];
  for (const s of r.sections) {
    const body = s.key === 'capabilities' && r.capabilities.length ? `<div class="caplinks">${caps}</div>` : sectionBody(s);
    if (!s.title) lead.push(`<div class="rlead">${body}</div>`);
    else if (s.key && s.detailed) detail.push(`<h4>${esc(s.title)}</h4>${body}`);
    else short.push(`<dt>${esc(s.title)}</dt><dd${s.key === 'know' ? ' class="know"' : ''}>${body}</dd>`);
  }
  const shortWords = words([r.title, r.change, ...r.categories, ...r.capabilities, ...r.capabilities.map(capTitle), ...r.sections.filter(s => !(s.key && s.detailed)).flatMap(s => [s.title, s.text, ...partWords(s)])]);
  const allWords = words([shortWords, ...r.sections.filter(s => s.key && s.detailed).flatMap(s => [s.title, s.text, ...partWords(s)])]);
  const toggle = detail.length ? '<div class="mode" role="group" aria-label="How much to show"><button type="button" data-m="short" aria-pressed="true">Short</button><button type="button" data-m="detailed" aria-pressed="false">Detailed</button></div>' : '';
  const meta = [r.date, `${r.archived ? 'archived' : 'active'} change ${r.change}`, r.capabilities.length ? `${r.capabilities.length} ${r.capabilities.length === 1 ? 'capability' : 'capabilities'}` : 'no spec changes', detail.length ? '' : 'short report'].filter(Boolean);
  return `<article class="report" data-report="${esc(r.folder ?? r.change)}" data-cats="${esc(r.categories.join('|'))}" data-text="${esc(allWords)}" data-text-short="${esc(shortWords)}">
<div class="rhead"><div><h3><a href="#report/${esc(r.folder ?? r.change)}">${esc(r.title || r.change)}</a></h3><p class="meta">${meta.map(esc).join(' · ')}</p></div>${toggle}</div>
${chips ? `<div class="chips">${chips}</div>` : ''}${lead.join('')}<dl>${short.join('')}</dl>${detail.length ? `<div class="detail">${detail.join('')}</div>` : ''}</article>`;
}

function reportsView(m, on) {
  const reports = m.reports ?? [];
  const cats = [...COUNTED, ...JUDGED].filter(c => reports.some(r => r.categories.includes(c)));
  const filters = cats.length ? `<div class="rbar" role="group" aria-label="Filter by category"><button type="button" class="chip" data-cat="" aria-pressed="true">All</button>${cats.map(c => `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>
<p class="legend"><span class="chip counted">Solid</span> categories are counted from the change's specs, with the number of requirements. <span class="chip judged">Dashed</span> ones were suggested in the draft and confirmed when the report was kept.</p>` : '';
  const body = reports.length ? `<div class="rbar"><input type="search" id="rq" placeholder="Search reports, decisions and findings (press /)" aria-label="Search reports"><div class="mode" role="group" aria-label="Show every report"><button type="button" data-all="short">All short</button><button type="button" data-all="detailed">All detailed</button></div></div>
${filters}<p class="legend" id="rcount" role="status" aria-live="polite">${reports.length} report${reports.length === 1 ? '' : 's'}</p>${reports.map(r => reportCard(r, m.reportsOnly ? null : m.pages)).join('\n')}<p class="empty" id="rnone" hidden>No report matches. Clear the search or pick All.</p>`
    : '<p class="empty">No reports kept yet. Run <code>/kit:report</code> on a change, read the draft, then say keep to add it here.</p>';
  return `<div class="view${on ? ' on' : ''}" data-view="reports"><main class="reports"><h2>Reports</h2>
<p class="purpose">One report per change, newest first. Each opens short. Switch to Detailed for the decisions, review findings and loose ends.</p>
${body}</main></div>`;
}


export function renderPage(m) {
  const only = !!m.reportsOnly;
  // reports: local -> the committed docs page carries no Reports tab and no report text (kit-close D7).
  const noReports = !only && !!m.reportsLocal;
  const tabs = `<header class="top"><h1 class="brand"><a href="${only ? '#reports' : '#overview'}">${esc(m.title)}</a></h1><div class="tabs" role="navigation" aria-label="Views">${only ? '' : '<a href="#overview" data-tab="caps">Capabilities</a>'}${noReports ? '' : `<a href="#reports" data-tab="reports">Reports<span class="n">${(m.reports ?? []).length}</span></a>`}</div></header>`;
  let caps = '';
  if (!only) {
    const tree = sortTree(m.tree ?? []);
    const pages = Object.keys(m.pages).sort().map(p => subPage(m.pages[p], p)).join('\n');
    caps = `<div class="view caps on" data-view="caps">
<nav aria-label="Docs"><p class="built">Living docs${m.builtFrom ? ` · built from ${esc(m.builtFrom)}` : ''}</p>
<input type="search" id="cq" class="search" placeholder="Search capabilities (press /)" aria-label="Search capabilities"><p class="sr" id="ccount" role="status" aria-live="polite"></p>
<div class="sort"><label for="sort-by">Sort</label><select id="sort-by"><option value="updated" selected>Last updated</option><option value="created">Created</option><option value="name">Name</option></select><button type="button" id="sort-dir" data-dir="desc">Newest first</button></div>
<div class="grp">App</div><ul><li><a href="#foundations">Foundations</a></li><li><a href="#tools">Tools</a></li></ul>
<div class="grp">Products</div>${tree.length ? `<ul data-tree>${treeItems(tree, m.pages)}</ul>` : '<p class="empty" style="margin-left:10px">No specs yet.</p>'}
<p class="empty" id="cnone" hidden style="margin-left:10px">No capability matches.</p>
</nav><div>
${overview(m)}
${pages}
${cardsPage(m.cards ?? [])}
${toolsPage(m.tools, m.toolsNote)}
</div></div>`;
  }
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="${PAGE_MARK}" content="${esc(m.builtFrom ?? '')}">
<title>${esc(m.title)} · ${only ? 'reports' : 'docs'}</title><style>${CSS}</style></head><body>
${tabs}
${caps}
${noReports ? '' : reportsView(m, only)}
<script>${SCRIPT(compareNodes.toString())}</script></body></html>
`;
}
