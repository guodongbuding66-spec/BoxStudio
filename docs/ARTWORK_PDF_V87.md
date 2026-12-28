# V87 已配准原生印刷图文 PDF / Registered native ink-only PDF

## 用户入口

- **生产交接与核验**：真实图文 + 结构刀线，选择附加独立 RGB 图文 PDF。候选包包含 `artwork/print.svg` 和 `artwork/print.pdf`；结构 PDF/DXF/SVG 与配准校样仍独立。候选交接不是印厂批准。
- **纸张拼版与用纸计算 → 印刷图文与刀线配准**：选纸张、咬口、间距、方向及实际已设计出血，核对预检/警告。下载 **印刷图文 PDF · RGB**；它使用正在预览的真实 SVG 源稿及同一 0°/90° 刚性摆放矩阵。对应独立刀版、图文 SVG、配准核对 SVG、计算单仍可下载。零可放置、参数修改、警告未确认、源错误或渲染阻断时不会提供旧的或部分 PDF。

## 实现边界

`src/artworkPdfV87.js` accepts only the validated, canonical V86 **ink-only** SVG and registration report, never a screenshot, a browser-print page, uploaded arbitrary SVG or mixed proof. A checked printable object list must exactly match the source groups. A placed sheet must match its actual plan, including every matrix and position. All copy appearances reuse one native PDF Form XObject with the source geometry in millimetres. Page coordinates convert mm to PDF points exactly; the source SVG y-down frame is handled by a single page matrix. Artboard is limited to 5080 mm per dimension.

The strict internal XML/path serializer in `artworkPdfGeometryV87.js` supports native line and cubic Bézier geometry, quadratic converted to equivalent cubic, circular/elliptic curves rendered as tightly subdivided cubics, compound outlines and even-odd/nonzero fills, stroke cap/join/dash, normal clip intersections and positive-winding clip unions, the canonical pure-white vector mask, nested local references, native axial/radial shading including alpha-stop soft masks, and individual fill/stroke opacity. It reuses exact font outlines and physical barcode/QR modules from the canonical SVG. Native path and compound path commands remain vector. No font fallback, embedded executable PDF code, external resources or generated marks.

`artworkPdfImagesV87.js` embeds supported common JFIF 8-bit JPEG as its original DCT bytes. Non-interlaced 8-bit PNG with supported color structure is decoded with verified CRC and PNG row filters, preserving exact channel values and sampling size; transparent images get a grayscale **SoftMask**, not the old JPEG white matte. Other decodable static PNG/JPEG/WebP variants are converted from their actual pixel dimensions by the browser without scaling, using decoded RGB samples and alpha; this route is explicitly reported. Animated images, corrupt data, mismatched orientation/dimensions, image/file limits and unsupported features block PDF. The PDF never paints a synthetic page-sized white background. User-authored white fills or code backgrounds are intentionally preserved.

The PDF is **DeviceRGB PDF 1.7, not PDF/X and not CMYK/ICC print certification**. Color output policy lives in `ARTWORK_PDF_COLOR_POLICY_V87`: a future verified device-link/ICC conversion must update primitive, shading, image and transparency blend spaces together, rather than simply renaming DeviceRGB. SVG remains the independent source of truth if PDF is unsupported. No implicit extra bleed, no structural line overlays, no calibrated finish/process simulation, no printer acceptance or regulation claim. The current registered imposition pipeline explicitly blocks special finishes (including the unsupported `separateFinishes:true` request); single design can use the already verified separate ordinary-ink/process workflow. A complex outline without verified real cut trim remains blocked for contour print imposition, even if structural-only nesting can compute it. Unsupported nested clip, gradient transform/repeat/stroke, group opacity or complex nonbinary masks produce an explicit error, not silently incomplete output.

APIs (async, return native `Uint8Array` bytes + JSON report):

- `artworkPdfFromSvgV87({svg,report,plan?})`: existing validated result.
- `buildSingleArtworkPdfV87(state,{doc,bleed,separateFinishes})`: validate fonts, geometry and source first.
- `buildImposedArtworkPdfV87(state,doc,settings,{actualBleed,acceptWarnings})`: same checked plan as independent structure.
- `mountImpositionInkPdfV87`: uses the host's cached current approved result, rechecks result/confirmation after async rendering. No project mutation.

Failures use `ARTWORK_PDF_BLOCKED` (with human-readable detail). Image resolution limit 16 million pixels per image, 40 million unique pixels in aggregate and 96 MB PDF.

## Reproducible engineering verification

```sh
node tests/v87-artwork-pdf.mjs
node tests/v87-artwork-pdf-browser.mjs /path/to/chromium
python tests/v87-artwork-pdf-pixels.py
node tests/v87-artwork-pdf-scanner.mjs
```

The pixel script uses independent Poppler PDF and Inkscape SVG engines at 254 dpi (10 px/mm) and compares premultiplied RGB and alpha. Fixture includes filled polygons, old shape fill, rich outlined text, painted vector symbols, pattern, native Bézier, transparent PNG over purple, variable-alpha axial shading, original JPEG DCT, cross-panel color, masked radial shading, single sheet and 90° rotated contour layouts. PDF image resources are reused across placements. The browser test downloads actual native PDF/SVG and matrix report from the real workbench, confirms warning and zero-fit gating, 390px layout and unchanged stored edit state/history. Scanner reads actual external PDF render and decodes CODE39 and QR via ZXing WASM; it does not assign any ISO/print-instrument grade. Visual proof is not a certified manufacturing proof.

Artifacts: `artifacts/v87-artwork-pdf/` (PDF files, SVG file companions, independent PNG renders/difference maps, report JSON, scanner results, desktop/mobile UI screenshots).
