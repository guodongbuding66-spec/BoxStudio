# V86 原创品牌视觉系统

Four full editable artwork masters: terrace (hexagonal tea gift carton, editorial / contour art), veil (hinged fragrance care box, seal and flowing lines), module (accessory / asymmetric modular grid), aster (gift / orbital and foil-like flat color). These are **example brand identities**, not claims of trademark clearance or certified product information. The names and example variables should be replaced and reviewed before commercial release. No competitor artwork, commercial logos or product photography were copied.

## Original vector assets and fonts

- All eight brand symbols and illustrations (brand-ridge, brand-seed, brand-veil, brand-petal, brand-module, brand-register, brand-orbit, brand-aster) are original procedural geometric artwork authored for BoxStudio in `src/brandArtworkV86.js`. Cubic/linear path source is shipped in the repository; generated native SVGs contain this provenance in metadata; native PDF includes an attribution comment. They may be used freely in packaging design; these example marks are not exclusive brand identifiers or a trademark clearance.
- Typeface hierarchy uses the embedded Noto Sans SC and Noto Serif SC packages. Sources: [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc), [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc). Local OFL license files: [Noto Sans SC](/assets/fonts-v79/noto-sc-full-OFL.txt), [Noto Serif SC](/assets/fonts-v79/noto-serif-full-OFL.txt). Actual available weights are selected, not synthesized. The actual outline, PDF/SVG, and 3D texture workflows use native font outlines. No raster text pasted into artwork.
- No new external image or font network requests. Existing local font packages are loaded on demand, and once loaded are cached. New symbols are editable shape/asset elements with position, size and color, available in the original brand category of the general vector resource library.

## Workflow

Design Templates → Brand Systems → Configure Brand (or actual proof → Configure Brand). Choose any of ten palettes or independently tune five semantic colors, three real CJK typography combinations, and six product/brand variables. Actual print panels and folded 3D preview are produced from the same editable draft. The current project never changes until Create; that opens a new project and preserves the existing one. Within a brand-system project, Design → Brand System makes changes to existing native elements in one undoable transaction.

Each linked element carries a master ID, semantic role and optional typography role. The tool compares the current attributes to the previously applied style. Manually changed color or font is preserved and detached from that role; moved or resized objects are never reconstructed. Locked objects, rich-text objects, extra elements, non-brand variables and other project data are not modified. Manually replaced panel fills are no longer linked. Project data is saved locally with normal project/portable ZIP serialization; previous templates retain their original behavior. No account or paid features.

The mobile switch separates Brand Settings and Actual Proof without resetting state. UI coalesces edits, keeps snapshots isolated, disables Apply until the current preview is ready, and reports text-glyph/overflow warnings and RGB contrast. Software render/preflight and RGB readability hints are not physical proofing, print color certification, regulatory validation, brand trademark review or advice to make claims about goods. Explicit structure overrides use an interior safe placement frame; review each panel and software warnings before production.

## Verification

`node tests/v86-brand-design.mjs` checks native state, original SVG/PDF paths, safe default designs, overrides, preservation and portable package roundtrip. `node tests/v86-brand-render-browser.mjs <chrome>` verifies each master with actual glyph checks and native print textures. `node tests/v86-brand-design-browser.mjs <chrome>` exercises the actual browser template and editor workflow, real 2D/3D proof, editing/undo, persistence, 390px controls, and SVG download.
