# V0.91 · 独立命名墨色与开窗出血的生产交接

## 参考工作流（公开文档）

- [Adobe Illustrator 色版预览](https://helpx.adobe.com/illustrator/desktop/manage-colors/learn-color-basics/preview-color-separations.html)：专色、过程色与叠印的可核对独立墨版，屏幕合成色不足以证明分版正确。本产品将“具名专色”移入明确的输出配置，具体对象、名称、网 tint、替代CMYK、挖空/叠印均独立指定，不从普通 RGB 颜色猜测墨色；实际单色板用原生 PDF 独立数字 RIP 核验。
- [Adobe Acrobat Pro Output Preview](https://helpx.adobe.com/acrobat/desktop/print-documents/manage-color-and-print-quality/previewing-output-acrobat-pro.html)：在交接前核对墨色和输出设备，实际印刷仍需另行确认。本版用户选择真实 ICC 在本机计算，检查报告、图文 SVG 和 PDF 的哈希、输出选择和刀线分别交叉核验。RGB 配准图不冒称专色软打样。
- [Adobe Illustrator 出血和印刷标记](https://helpx.adobe.com/illustrator/desktop/save-and-export/export-files-to-different-formats/add-printers-marks-and-bleeds.html) 和 [Esko ArtiosCAD](https://docs.esko.com/docs/en-us/artioscad/23.07/userguide/en-us/common/ac/topic/UG1_Introduction_id306694UON27.html)：真实刀线与出血是不同的几何。孔内废料保留核验过的印刷延伸，实际切口不变；旧版源刀版和配准原点不变。仅数学可证明的轴对齐矩形外轮廓+已有原生矩形/圆角孔支持。本版不自动填补没有绘制的图文。
- [Ghent PDF Output Suite](https://gwg.org/resources/ghent-pdf-output-suite/) 指出 ICC 混合空间的隔离组在 PDF 1.6/PDF/X-4 工作流处理中存在明确的兼容性疑问。因此 R9 的原生 CMYK Normal 透明组保留为独立普通 PDF 候选；R10 专色路径不允许混用此透明模式，**不是 PDF/X-4 认证**。

## 当前实现边界

1. 真实独立图文 PDF 允许对注册的原生不透明简单几何指定命名墨色、浓度、明确挖空或叠印。实际 `/Separation` 色空间、原生 `scn`/`SCN` 及 ExtGState，普通图文仍走指定 ICC；真实命名墨版独立于刀线/局部工艺。RGB 源 SVG 不带专色属性；ZIP 需使用 PDF 作候选。已指定对象被删、名称冲突、输出模式不匹配、透明/渐变/位图专色等均拒绝，而非默默转普通墨色。
2. 已验证矩形外边和同源窗孔为真实矢量正出血：使用实际绘制的装饰油墨，窗孔核心保留透明/无墨，实际外轮廓 CUT、内窗 CUT、折线和文案关键净距不变；没有自动扩展背景。0 mm 保留旧行为；其它刀版形状或不足安全距离时失败。报告还需与实际原生 SVG 剪裁路径、原始 CUT 直线段、原生四分之一圆弧、画板余量交叉一致。
3. 交接 `manifest.json`/`review/report.json`/实际 PDF renderer 的专色对象、名称、替代 CMYK、tint、叠印、墨版数量全部关联，并有真实 SVG/PDF/刀版的文件摘要。输入文件以可信独立渠道比对清单摘要；自校验不是签名。旧 R1–9 候选没有专色配置字段时仍兼容。结构单独交接不包含或宣称图文专色配置。
4. 仅软件数字证明，不含专色商业对色库或白墨、烫金/透明墨、光油、真实迭印/非 Normal 混合、自动陷印、真实屏幕 CMYK 软打样、物理色彩或实物打样、PDF/X。合成测试 ICC 仅用于数字回归，绝不作为工厂输出 profile。
