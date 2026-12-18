# Trial: pictures on the docs page (2026-12-18)

What: a throwaway clone of this repository in `../temp`, with the new `docs.mjs` and `docs-page.mjs`, and one real 1280×800 JPEG (45 KB, taken with the Playwright CLI) in the archived visual-check change's `pictures/` folder.

| Check | Result |
|---|---|
| `docs.mjs build` | same counts as before (23 specs, 273 requirements), no warnings |
| Visual check feature page | "How it looks", "From visual-check · 2026-12-18", the picture above the requirements |
| Picture loads from the page, linked by a relative path | yes, served from the clone |
| Click opens full size | yes, link to the file in a new tab |
| Other feature pages | no "How it looks" section, unchanged |

Changed after the look: a single phone picture would have stretched to the full column, so pictures are capped at 480 px high.
