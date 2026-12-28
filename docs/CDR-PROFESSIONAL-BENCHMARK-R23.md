# R23 · CorelDRAW 专业对标：文档复用、精确变换与印刷出血
本轮沿用 R22 的官方研究清单、550 项原始设计研究与已有 BoxStudio 真实测试。目的为纸盒/唛头专业工作流更强，并非声称已经将 CDR 全部功能和界面、生态、专业印刷标准逐项超越。资料均为官方公开功能说明；未运行未获许可证的 CDR 软件，也不复制其代码、标识、素材、专有格式。查阅日期 2026-12-26。
## 对标证据
|来源|学习点|BoxStudio 本轮优先落实|
|---|---|---|
|[文档色板](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Document-palette.html)、[创建颜色样式](https://product.corel.com/help/CorelDRAW/540111186/Documentation-Windows/CorelDRAW-en/CorelDRAW-Create-and-apply-color-styles.html)、[编辑颜色样式](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Edit-color-styles.html)|把文档所用颜色独立可视化；将可复用的颜色命名，编辑样式时明确变动范围和当前覆盖；样式的文档所有权和备份比单次颜色替换更重要。|在原生编辑模型中做有确定来源、范围和可见保护状态的复用，不用导出彩色截图冒充可编辑图文，不把一次复制冒称引用。|
|[创建与编辑符号](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Create-edit-and-delete-symbols.html)、[符号实例](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Use-symbols-in-drawings.html)、[链接资产](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Work-with-linked-assets.html)|实例和源关系明确，有独立位置等本地属性，修改源可影响实例，但用户能断开引用并保留本地对象。|复用工作流必须区分不可变历史快照、显式关联及真实同步；不让图库变化悄悄改掉客户旧稿。|
|[复制与步进重复](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Copy-duplicate-and-delete-objects.html)、[变换对象](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Transform-objects.html)、[旋转与镜像](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Rotate-and-mirror-objects.html)|复制与变换区分源对象和派生对象；显示可选参考点、绝对/相对毫米和变换副本数量；枢轴可设。|补充现有网格/节点/精确分布之外的真实参考点变换；明确预览结果、可设置数值、逐步/整体撤销，避免跨版或落在实际不安全区域。|
|[印刷标记与出血](https://product.corel.com/help/CorelDRAW/540111176/Documentation-Windows/CorelDRAW-en/CorelDRAW-Printers-marks.html)|出血是画面主动延伸，须设置限制；与裁切、注册标记和实际纸张位置区别，不等于自动补色。|限定 0427 四个运动接收孔的真实出血区域，保留孔无墨核心、实际刀线不动；可支持的真实源路径和模式才放行。仍需物理刀模、纸样、套准和工艺核验。|
## 界面约束
统一已有中英文层级、毫米输入与可见状态，控件仅在本任务的对象上下文启用；用户应能在应用前看到哪些实例或对象会变动、哪些被保护、坐标和核验范围。桌面和 390px 触控均用实际工作台路径操作。保留深色文本、适度分隔、稳定的焦点返回、真实非打印标记和合理的点击目标，不靠装饰或浮夸动效。实际 SVG/PDF、分色及历史工程回归比宣传词重要。
