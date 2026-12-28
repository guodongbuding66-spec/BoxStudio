# Production handoff: independent native artwork PDF (Round 6)

A native artwork PDF is now an explicit option in the production candidate
handoff dialog. It is generated from the *same exact ink-only SVG* that the
user can review and receives in the archive. The actual structural PDF, DXF,
and SVG remain independent; knife and crease lines are not added to ink-only
artwork. The existing registration overlay remains a review document, not an
ink plate.

When the option is selected, the renderer must succeed or the candidate is
blocked; there is no implicit drop back to SVG-only. A deliberate SVG-only
candidate remains possible. The optional editable project is still excluded
by default. The report records the renderer result plus the SHA-256 of the
exact artwork SVG and exact PDF. The manifest independently binds those two
files; the verifier checks the links and their roles, lengths, bytes, and
the confirmation state. Old V86 handoff packages without an artwork-PDF
member remain verifiable.

This is an ordinary RGB PDF 1.7 candidate, not a claim of PDF/X conformity,
CMYK conversion, ICC/press calibration, or a factory's approval. Explicit
PDF/X-candidate mode is blocked for this renderer instead of emitting a
misleading PDF/X label. Author-drawn bleed can be preserved subject to
existing clipping checks; the software does not invent ink extension.
Separate local-face finish files are still separate. Proof, print and
manufacturing files must not be substituted for one another.

## Actual acceptance fixture

The actual browser download contains a red production polygon, filled blue
legacy shape, an original alpha PNG over a purple underlay, and a genuine
green cubic path. The checker compared the generated SVG (Inkscape) and
downloaded PDF (Poppler) at 144 dpi:

| Sample | RGB of both independent renders |
| --- | --- |
| Red polygon | 221, 32, 48 |
| Blue shape | 32, 77, 219 |
| Visible purple under image alpha | 128, 70, 179 |
| Orange image | 235, 165, 30 |
| Green cubic ink | 35, 158, 85 |
| Unpainted paper display | 255, 255, 255 |

Ghostscript independently rendered these as alpha 255 for the five painted
points and alpha 0 for unpainted paper. No white rectangle was added to
simulate transparency. This fixture targets the earlier historical PDF
omission of polygon, fill and image; it is not a press proof.

Reproduce:
```sh
node tests/v87-handoff-pdf.mjs
node tests/v87-handoff-pdf-browser.mjs PATH_TO_CHROME
python tests/v87-handoff-pdf-render.py
```

The first command tests only the handoff adapter contracts with an explicit
stub; the second downloads the actual app-generated ZIP; the third requires
Inkscape, Poppler, Ghostscript and Pillow. The last two commands validate
real output and sample pixels, not mocked files.

## Cross-workstream compound vector fixture

The separate Boolean engine was tested at its actual live-subtraction
data/API boundary with one rectangular print badge and two closed cubic
cutters. The independent underlying design is purple, the badge is red, and
the holes must reveal the purple; the band between holes must remain red.
The strict ink renderer was exercised in both a verified single-up handoff
and a four-up 90° sheet (native source Form reuse). Twenty sample positions
matched Inkscape SVG and Poppler PDF **exactly**, including both hole
centers and the mid-band in every rotated copy. Ghostscript alpha confirmed
that unpainted sheet points are genuinely transparent, not white ink.

This is independent confirmation of the print/export chain, not a claim that
every crossing Boolean is exact. The Boolean engine explicitly approximates
intersecting curved contours subject to its declared tolerance; these nested
non-crossing curves retain exact source cubic segments.

```sh
node tests/v87-compound-ink-integration.mjs
python tests/v87-compound-ink-render.py
```
