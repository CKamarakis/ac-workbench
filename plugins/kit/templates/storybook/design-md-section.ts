// The kit's DESIGN.md reader for the component page (component-page design D2; spec: design-system "Descriptions read
// from DESIGN.md"). Pure, so it's tested without Storybook. Copied to .storybook/ by /kit:design-system.

export const missingNote = (name: string): string => `No DESIGN.md section named "${name}".`;
export const emptyNote = (name: string): string => `DESIGN.md section "${name}" is empty.`;

/** The text of one `### <name>` entry in DESIGN.md's `## Components` section, up to the next heading.
 *  A missing entry gives a note instead of an error, so the page still builds. */
export function sectionOf(designMd: string, name: string): string {
  const lines = designMd.replace(/\r\n/g, '\n').split('\n');
  const comp = lines.findIndex(l => /^## +Components\s*$/i.test(l));
  if (comp === -1) return missingNote(name);
  const want = name.trim().toLowerCase();
  let start = -1;
  for (let i = comp + 1; i < lines.length; i++) {
    if (/^## /.test(lines[i])) break;
    const m = /^### +(.+?)\s*$/.exec(lines[i]);
    if (m && m[1].toLowerCase() === want) { start = i; break; }
  }
  if (start === -1) return missingNote(name);
  const body: string[] = [];
  for (const l of lines.slice(start + 1)) {
    if (/^#{1,3} /.test(l)) break;
    body.push(l);
  }
  return body.join('\n').trim() || emptyNote(name);
}
