# V87 compound path validation (round 6)

## Reproducible tests

    node tests/v87-compound-path.mjs
    node tests/v87-compound-path-browser.mjs /path/to/chrome-headless-shell

Chromium writes real SVG/PDF and screenshots by default to artifacts/v87-compound-path/ (override with BOXSTUDIO_V87_OUTPUT). The model test checks all four Boolean predicates densely across overlapping rectangle samples, intersecting curved contours, disjoint/empty/invalid cases, exact cubic nested holes, canonical SVG and native PDF command paths, texture atlas, live editing, restore, flattened copies, groups/clipboard, preflight, and opaque rectangle paint / Candidate gate.

**Observed results:** model PASS; **29/29 real browser checks PASS**. Earlier V86 native path and V85 grouping model regressions PASS. The subsequent conservative near-gap rejection and visible-solid-rectangle PDF/X Candidate gates were additionally verified in the model test.

Browser operations performed against actual /box entry:

- Real precise primitive creation (rectangle and two four-cubic circles); refusal of an open operand; one history entry for live compound; unchanged structure.
- True multi-subpath even-odd SVG, two exact cubic hole contours, and matching browser-screen / folded texture RGB pixels.
- Actual center handle drag with live Boolean update and one atomic commit, undo and redo, exact numeric millimetre operand movement, rejection of an out-of-face move.
- Actual Union, XOR, Subtract changes; refusal of empty intersection; actual intersect of a separate overlapping rectangle pair.
- Actual downloads of native SVG and PDF, with no operand or V62 guide overlay.
- Browser reload retains operands; flattened duplicate retains holes and original live compound; Restore and Undo; lock; same-face group; isolated live compound edit; 390px real mobile touch controls, no horizontal overflow.

## Independent render evidence

Core sample in straight-tuck-end front panel:
- base rectangle local X=10–90, Y=10–70, orange #d88e37;
- exact four-cubic circle operands, centers (32,40) and (68,40), radius 8mm;
- opaque contrasting legacy rectangular underlay #245ca9;
- separate unfilled legacy rectangle near (105,100).
- The actual model has 3 exact retained closed contours, 0 approximated. Native path has 8 cubic segments and 3 closes, with even-odd fill.

Actual downloaded production SVG independently rendered using Inkscape 144dpi (2187×1717); actual downloaded PDF rendered using Poppler 144dpi (2188×1717); the advanced legacy PDF serializer sample was also rendered independently. Exact sample values:

| Front panel local mm | Actual browser 2D | Folded texture | Inkscape downloaded SVG | Poppler downloaded PDF | Poppler advanced PDF sample |
|---|---|---|---|---|---|
| (32,40) left hole | 36,92,169 | 36,92,169 | 36,92,169 | 36,92,169 | 36,92,169 |
| (68,40) right hole | 36,92,169 | 36,92,169 | 36,92,169 | 36,92,169 | 36,92,169 |
| (50,40) center | 216,142,55 | 216,142,55 | 216,142,55 | 216,142,55 | 216,142,55 |
| (105,100) unfilled rectangle interior | not sampled | 255,255,255 | 255,255,255 | 255,255,255 | 255,255,255 |

The actual downloaded SVG parses as standard XML: one compound object, zero V62 screen-guide layers. The actual PDF is one 1093.61×858.345 pt page and contains native cubic c, three h operators and f*. Independent render corroborates transparent holes instead of merely inspecting operators. No PDF/X certification claim.

Example output captures from the browser are initial-compound.png, live-compound-editor.png, face-texture.png, production-compound.svg, and production-compound.pdf. Independent Inkscape/Poppler render outputs are evidence generated from the actual downloaded files.
