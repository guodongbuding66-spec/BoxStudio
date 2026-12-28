# R17 · 原生图元节点编辑和组织
## 研究先于实现
公开一手资料（仅学习交互原则与几何语义，不复制商业素材或源代码）：
- Adobe Illustrator [Direct Selection路径段调节](https://helpx.adobe.com/illustrator/desktop/draw-shapes-and-paths/modify-paths/adjust-path-segments.html)：明确选中锚点、方向柄和路径段，局部编辑不影响其他路径。
- [显示或隐藏方向线](https://helpx.adobe.com/illustrator/desktop/draw-shapes-and-paths/learn-drawing-basics/set-direction-lines-and-points-appearance.html)、[添加/删除锚点](https://helpx.adobe.com/uk/illustrator/desktop/draw-shapes-and-paths/modify-paths/add-or-remove-anchor-points.html)：保持可见控制柄、直接选择和精确位置。
- [隔离对象](https://helpx.adobe.com/uk/illustrator/desktop/manage-objects/select-objects/isolate-objects.html)、[绘制层序](https://helpx.adobe.com/illustrator/desktop/manage-objects/arrange-objects/change-the-stacking-order-of-objects.html)：选中子图元单独查看，前后绘制顺序应真实影响输出。
- [SVG 2 Paths](https://www.w3.org/TR/SVG2/paths.html) 及 [Painting](https://www.w3.org/TR/SVG2/painting.html)：M/L/C/Z 几何和 closepath 的描边连接区别、一个 paint primitive 中多条 subpath 和 evenodd/nonzero 复合填充的孔洞规则。

R16已支持本机图标导入和真实逐图元改色，但没有几何锚点/控制柄和选中的实际路径组织。R17把这一能力建在已保留原生 M/L/C/Z 的自包含私人图标快照上：几何活动在独立草稿上发生，明确最终应用范围；复合轮廓不拆成错误的单独色块，闭合与开放、实际画板与物理坐标区别明确。不能保证几何或输出的操作明确拒绝；无损分割使用 de Casteljau 计算，真实变形则明确改变几何。既有图标输出、项目与图库数据不应因新的编辑器存在而自动变化。
