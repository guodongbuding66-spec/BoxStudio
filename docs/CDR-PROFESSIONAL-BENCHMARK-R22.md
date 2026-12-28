# CorelDRAW 专业对标 R22 · 先研究，再实现
用户目标：包装结构、印刷图文、唛头专业工作流比 CDR 更专业。不是声称整个通用矢量软件已经被替代。采用原有 BoxStudio 免费/no-login、真实 mm、零出血/独立生产文件、可编辑和本地数据设计，不复制专有代码、素材、商标或图标。
## 官方证据（2026-12-26）
本表为官方文档和已有 BoxStudio 实际操作证据，不冒称运行了未获得许可证的 CDR 桌面软件或完整测过其 UI/动效。
|官方功能证据|具体可学习点|R21 现状与 R22 可核验目标|
|---|---|---|
|[曲线对象](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Curve-objects.html)、[节点选择](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Select-and-move-nodes.html)、[节点对齐分布](https://product.corel.com/help/CorelDRAW/540111148/CorelDRAW-en/CorelDRAW-Align-distribute-nodes.html)|曲线节点和独立手柄、可选参考位置、排列坐标及多节点选取；节点编辑属性栏、不同节点状态和可见手柄使当前操作明确|原生钢笔、三次 Bézier 已通过；增强多锚点选择、毫米精确对齐/间距及保留手柄拓扑，真实预览后原子提交，原生图文输出复核|
|[定位对象](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Position-objects.html)、[对齐与分布](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Align-and-distribute-objects.html)|参考原点、绝对/相对坐标、键盘步长、以边缘或中心为参考；把关键数值紧邻对象|已有 px/mm 移动、参考线、固定参考对象分布、对象导航和组合，回归不能退化；后续文字基线、复杂轮廓对齐与更多锚点都需独立验收|
|[查找和替换对象](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Find-and-replace-objects.html)、[样式](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Apply-styles-and-style-sets.html)|范围、匹配属性、结果定位、重复应用与覆盖提示；操作应先看到匹配再有意修改|R21 对象导航只选择不批量改，本轮重点独立唛头的精确逐项替换、范围、变量/混排/锁定保护、单撤销；不限纸盒通用颜色样式的完整复制|
|[符号](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Create-edit-and-delete-symbols.html)|跨项目复用，明确实例与源、分离链接；独立管理图库|R21 75原生标识、个人图库、原生双面标识组、组件/个人备份；保持用户18私人图标原生字节。未来增强真正链接式实例，不能把复制冒称链接|
|[印前预览](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Preview-print-jobs.html)、[分色](https://product.corel.com/help/CorelDRAW/540223850/Main/EN/Documentation/CorelDRAW-Printing-color-separations.html)、[叠印](https://product.corel.com/help/CorelDRAW/540111147/CorelDRAW-en/CorelDRAW-Color-trapping-and-overprinting.html)、[PDF 导出](https://product.corel.com/help/CorelDRAW/540227992/Main/EN/Documentation/CorelDRAW-Exporting-documents-as-PDF-files.html)|真实色版、印前问题清单、颜色模式、预览/生产区分、叠印设置与预置；高风险设置不能静默切换|R21 单张/四拼四插孔 RGB 真实剪裁；已有其他类型 LittleCMS、可选单 K、具名专色。R22 重点四孔实际 ICCBased CMYK、单 K/挖空和真实文件内 ICC SHA/裁切路径核验，单张/旋转拼版实际独立分色数字验收。局部工艺、透明、具名专色、正出血等仅验证范围内放行。非 PDF/X、不声称纸样色准或实体码等级|
## 原创界面设计取舍
- **排版、颜色、图标：**继续使用已有独立图标和设计系统；工具和属性放在操作上下文，按层级区分名称/数值/警告；已核验、未核验和禁止明确文字，不用颜色单独传达状态。禁用真实不可用控制而非放置假按钮；保留稳定舞台和可关闭面板。
- **控件与交互：**提供候选预览、明确范围和原子应用；键盘、触屏、精确 mm、撤销/重做；不隐藏被锁定及不能修改对象的原因，勿默认修改全部对象。保持低动效干扰，状态切换即时但不假装变更结果。
- **可验收的超越方向：**普通矢量功能向 CDR 的成熟流程靠拢；针对包装任务将真实刀线、折叠、材料、结构安全、图文裁切、可变唛头、实际分色、文件清单校验连为一体，以可复验文件和真实操作证明。CDR 的原生格式、全文字排版、交互效果、色彩管理、专业 RIP/PDF/X、生态和成熟度仍有待比较；不得宣称全功能超越。
