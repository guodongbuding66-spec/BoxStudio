# R25 专业对标：独立码、精确图像变换、关联色彩协调

在第 24 轮已验证候选基础上升级。此前 550 个资料/项目的设计研究作为长期基础；本轮优先处理真实导出已知缺口，并以厂商/标准组织文档作为可观察功能的独立设计参考，不复制竞争者代码、素材或标识。

|官方参考（2026-12-27）|具体可借鉴的工作流程|本轮软件验收标准|
|---|---|---|
|[DENSO WAVE：QR code area](https://www.qrcode.com/en/howto/code.html)|常规 QR 四周需要各四个模块宽的实际留白；模块尺寸、印刷和读取能力分别考虑。|不同面上两个不同实际编码，各面与每个拼版位置都独立从输出物解码，不能仅找到一张就通过。实际四周留白先检查后裁取；可印墨线入侵的反例必须拒绝或如实提示，不能靠解码器新增白边掩盖。|
|[CorelDRAW：Rotate and mirror objects](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Rotate-and-mirror-objects.html)|可选绝对标尺坐标或相对对象的旋转中心，精确角度，移动中心点。|非对称四角图片绕面内毫米轴旋转后，图像方向及裁剪在真实输出与2D/3D相符；再经过拼版刚性变换仅一次。结构刀线保持原样。|
|[W3C：SVG 2 coordinate systems](https://www.w3.org/TR/SVG/coords.html)|图像矩形与 preserveAspectRatio 决定 contain、cover、stretch 的比例及位置。|原像素图作为图像资源，按已验证的 fit/clip 转换；不把画布截图冒充原始图像。不能验证的格式和参数必须明确阻断。|
|[CorelDRAW：Edit color styles](https://product.corel.com/help/CorelDRAW/Documentation-Windows/CorelDRAW-en/CorelDRAW-Edit-color-styles.html)|同时编辑多个关联颜色、保持关系或按规则协调，预览色样作用。|只修改用户选中的文档源色及明确有效的关联通道，不以同色匹配冒充链接，局部覆盖、独立快照、受保护对象保留；预览后一次提交、一键撤销。|

视觉目标：稳定的操作位置、清楚的单位和面/图层语境；色样显示旧色/新色、引用范围和实际影响。清晰的构建身份避免旧版地址混淆。1440px 与 390px 实际浏览器操作，不出现水平溢出或虚假按钮。电子解码/软件颜色和坐标证明并非实体打样、认证扫码或整体超越 CDR 的结论。
