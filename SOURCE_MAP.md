# Source map: Neon transcript → files

Extracted from the Gemini share-page transcript at
`/cursor/stores/user/grok-bot/agents/5c7f0ea9-3bb0-409a-9f9d-79a12b1b5938/assets/01M8YK9WS6HPK7W6ZR0Q8KM6RD.txt`
(source: https://share.gemini.google/Ni1RyAZavg6K), dated December 3, 2026.
Neon produced a single version of each file (no later revisions). Line numbers
below are 1-based in that transcript dump.

| File | Transcript location | Notes |
|---|---|---|
| `scripts/fetch_real.py` | lines 97–282 (fence; content 98–281) | Phase 1. Not executed in the chat. |
| `js/grammar.js` | lines 300–561 (fence; content 301–560) | Phase 2. |
| `data/fakes.json` | lines 565–609 (fence; content 566–608) | Phase 2. 40 hand-written fakes. |
| `index.html` | lines 617–740 (fence; content 618–739) | Phase 3. |
| `css/style.css` | lines 744–1167 (fence; content 745–1166) | Phase 3. |
| `js/app.js` | lines 1171–1500 (fence; content 1172–1499) | Phase 3. |
| `scripts/qa_grammar.mjs` | lines 1506–1530 (fence; content 1507–1529) | Phase 4 QA harness. Not executed in the chat. |
| `README.md` | lines 1538–1575 (intended as one markdown file) | Nested fences inside the README broke the share-page dump. See FIXES.md. |
| `data/real.json` | not present | Neon reported corpus size 0; script was never run. Generated later by running Neon's `scripts/fetch_real.py`. |

Neon also listed five “sample real 2026 arXiv titles” and two collision papers
in the chat report-back (lines 1604–1610 and 290–295). Those IDs were not
hardcoded into the game files. Verification results are in FIXES.md.
