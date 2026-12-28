# R24 · 精确变换、跨面文档色样、接收孔实际印刷出血

## 对标研究（2026-12-27）
本轮是在 R23 已验证的候选版本上继续。研究和实现不是对竞争者代码、资源或商标的复制。550 项设计研究已经完成，本轮只针对具体未闭环缺口补充官方工作流证据。

|公开参考|观察到的工作流|本轮可验证标准|
|---|---|---|
|[CorelDRAW Rotate and mirror objects](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Rotate-and-mirror-objects.html)|绝对标尺坐标或相对对象的旋转中心、角度输入、直接操纵|同一个物理毫米轴心必须贯穿纸盒画布、原生输出、拼版；不能仅改变外框。非直角及直角都验证，保留结构刀线。|
|[CorelDRAW Color styles](https://product.corel.com/help/CorelDRAW/540111186/Documentation-Windows/CorelDRAW-en/CorelDRAW-Color-styles.html)|文档内可重用、修改并解除颜色关联|明确显示来源和引用，跨纸盒面关联，普通同色独立对象不变化，局部覆盖及撤销，真原生输出与项目数据一致。|
|[CorelDRAW Create and apply color styles](https://product.corel.com/help/CorelDRAW/540111186/Documentation-Windows/CorelDRAW-en/CorelDRAW-Create-and-apply-color-styles.html)|独立色样、色彩协调、应用于对象|当前优先严格限定真实颜色链接的对象/属性；不以批量同色替换冒充关联。不冒称已具备完整 CDR 色彩协调。|
|[Adobe Illustrator PDF marks, bleeds and color output options](https://helpx.adobe.com/illustrator/desktop/save-and-export/export-files-to-different-formats/pdf-marks-bleeds-and-color-output-options.html)|出血距离和颜色输出为制作文件时明确控制的设置|实际外扩墨域与拼版预留明确分离，四孔仍保留物理刀线和无墨核心，采用实际 PDF 分色和透明区验证，而非仅检查选项文案。|

## 布局与交互约束
- 保留已有专业工作台：命令工具架、明确对象/面语境、可收起的独立面板、唯一真实编辑状态。
- 高密度属性信息使用清晰层级、紧凑字段、数值和单位；需要用户确认实际影响范围时，先预览再原子提交。
- 不新增无作用按钮或制造性宣称；危险、不受支持或未验证的输出路径明确阻断。
- 用 1440px 和 390px 真实 Chromium 页面检查，实际下载的 PDF/SVG/DXF、项目 ZIP 和旧版迁移分开验收。
- 回归保护 R23 唛头文字色样、公共图标、用户本机数据和所有早期累计功能。
- 独立软件数字验证不等于实体样盒、颜色打样、认证 PDF/X 或全行业全面超越。
