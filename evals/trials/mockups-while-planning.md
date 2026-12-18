# Trial: mockups while planning (2026-12-18)

What: the routing rule "Mockups while planning", followed by hand in a throwaway git repository in `../temp`.

| Check | Result |
|---|---|
| Mockup written to `.git/kit-mockup.html` (`git rev-parse --git-dir`) | yes, one file |
| Opened on the user's computer with `start "" <path>` from Git Bash | yes, in the default browser |
| `git status --short` afterwards | empty: nothing left in the working tree |
| Size | about 1 KB of plain HTML and CSS, a settings screen with a nav, tabs and a side panel |

Not covered: a live planning session where Claude decides on its own that a layout is hard to picture. The rule's wording is checked by a unit test and an eval case. Whether Claude offers it at the right moments is a judgment call, left to real use.
