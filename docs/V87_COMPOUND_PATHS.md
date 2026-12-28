# V87 — Live compound printed paths

The **Artwork** workspace now has a separate **基础轮廓 / 复合布尔 / 编辑操作数** tool row. These are printed graphics, not CAD cut, crease, or perforation paths. They never alter the structural geometry.

## Workflow

1. Create a precisely sized rectangle or four-cubic ellipse in an actual print face, or make a closed native V86 pen path.
2. Choose 2–12 visible, unlocked, independent closed paths on one face in **复合布尔**. Choose Union (联合), Subtract (减去), Intersect (相交), or XOR (排除重叠). Select the base object explicitly.
3. Apply: one live compound replaces the selected objects at the base's former stacking location. Its paint starts with the base's paint. Original operands, including their editable local Bézier nodes and paint, are retained within the compound and are not separately printed.
4. Edit the current operation, move an indexed operand by exact local millimetres, or drag its outline/center handle on the actual 2D canvas. The result is recomputed during the gesture, and one history entry is added on release. Cancelled gestures do not add history.
5. **还原全部操作数** restores separate editable objects with their original contour geometry and paint at their current positions. **展平副本** creates an independent fixed multi-subpath graphic while retaining the live original. A flattened compound can participate in a subsequent live Boolean operation.
6. The compound itself supports ordinary lock, same-face grouping, isolation, copy/paste, layer order, precise position/scale/rotation, undo/redo, and browser save/reload.

## Geometry and printing boundary

- A live result is a real arrangement of closed boundary contours, **one path with explicit even-odd fill**, not a white fill hiding a cutter, a cosmetic mask, or a screenshot.
- Nested and non-intersecting contours retain their authored cubic control points exactly. Crossing curves are adaptively flattened at **0.005 mm** physical deviation tolerance, split at intersections, classified, and connected into closed result loops. The UI and preflight distinguish exact vs approximated contours. A non-crossing curve pair separated by less than twice that tolerance is rejected rather than asserted to be precisely disjoint.
- Only closed, simple native V86 paths or already flattened simple multi-contour compound paths are supported as operands. Open paths, arbitrary imported non-node SVG, text, images, CAD geometry, mixed print faces, locked/hidden objects, still-grouped operands, and live nested compounds are rejected without deleting the source. For a live compound used in another operation, first make a flattened copy.
- Empty results, self-intersections, ambiguous sub-tolerance gaps, out-of-face bounds (including stroke and original control hull), and computation/point budgets also reject atomically.
- Bounded limits: 2–12 operands, 1,800 flattened input segments, 6,000 result edges/nodes. Flattening is a static geometry snapshot: subsequent scaling scales its existing approximation rather than recovering the prior mathematical intersection.
- Shared output is native multi-subpath SVG / Canvas even-odd fill / native PDF f* or B*, with explicit solid fill and optional physical round stroke. Production compound support is also registered in the strict V86 canonical artwork source used by print-only SVG/PDF and imposition.
- The ordinary/advanced legacy production PDF paths support the new native compound and opaque solid legacy rectangles; no-fill legacy rectangles preserve the prior outline-only behavior. The legacy standalone SVG exporter now removes the non-printing V62 guide overlay and materializes structural line styling so outside renderers do not paint an unintended black overlay.
- These are not claims of arbitrary multi-contour path-node editing, exact arbitrary cubic intersection algebra, all historical artwork appearance fidelity, ICC color conversion, or PDF/X certification. Solid RGB path/compound and legacy shape fills are blocked from the legacy PDF/X Candidate route until appropriate ICC verification. Semi-transparent/complex legacy shape paint is not promoted to an opaque solid.
