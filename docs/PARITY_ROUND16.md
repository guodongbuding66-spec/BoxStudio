# R16 — 原生矢量兼容、逐图元编辑与图库管理
先研究输入的真实 SVG 结构及 R15 行为，确认此前以保护描边精度为目的限制了全部非等比变换；实际上无描边实色填充路径可以精确进行有限仿射变换。用户提供的原SVG确实因这种形态被拒绝。私人验证只在独立本机目录完成，不将上传图形或派生内容放入公共源码、测试fixture或默认库。
## 参考
- W3C SVG 2路径：https://www.w3.org/TR/SVG2/paths.html
- W3C SVG 2基本形状：https://www.w3.org/TR/SVG2/shapes.html
- W3C SVG 2填充、描边：https://www.w3.org/TR/SVG2/painting.html
- Adobe Illustrator实际颜色编辑交互：https://helpx.adobe.com/ca/illustrator/desktop/manage-colors/modify-colors/edit-colors-using-edit-colors-dialog.html
- Adobe Illustrator选择图文后应用颜色：https://helpx.adobe.com/uk/illustrator/desktop/manage-colors/modify-colors/assign-new-colors-to-selected-artwork.html

设计方向：以实际SVG标准的几何、单位和填充规则为依据，不追求以静默栅格化伪装兼容。保留原始真实输出，并区分椭圆弧的可量化 Bézier 表达误差与其余精确路径。未知或不支持的效果明确报错。图库操作保持用户本机范围，编辑的项目快照及图库版本相互独立；多选、筛选、批量编辑、确认删除、撤销与精准预览分别有明确的可执行语义。颜色使用真实原生RGB和已有现代ICC CMYK输出路径，不伪造认证或印厂输出。第三方原有素材仅由用户确认使用权后在自己的浏览器导入。
