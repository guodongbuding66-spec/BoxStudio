# V88 生产交接：实际 ICCBased CMYK 与实测尺寸口径

## 独立图文色彩模式

「生产交接与核验」的 **真实图文 + 结构刀线** 模式中，先选择「附原生图文 PDF」，再选择原生 RGB（原有路径）或 ICCBased CMYK（印厂指定色彩）。CMYK 必须选择本地、有效的 CMYK 印厂输出 ICC/ICM 文件（最大 8 MB），指定相对色度、感知、饱和度或绝对色度；黑点补偿仅在相容意图可用。文件只在当前对话框内读取，不发送服务器、不写入项目永久储存、不附上额外的原始 ICC 文件；为解释 PDF 色值，实际 PDF 内含所选 ICC。

图文单张利用已配准的相同真实 SVG、毫米原点与对象数据。新 ICCBased PDF 使用 LittleCMS 真实 sRGB→CMYK 转换。输出包含独立图文 PDF、原有 RGB SVG、结构 SVG/PDF/DXF、配准校样，以及逐文件摘要。配准预览的 SVG 不是 CMYK 软打样；用户需用印厂输出条件核验颜色和实物。普通 ICCBased PDF 不等同 PDF/X（未写入虚假的 PDF/X 标志），不冒充工厂认证。透明对象、未验证混合空间或不支持的 ICC/图文明确阻止 CMYK 输出，用户可显式选择既有 RGB 路径；不会自动降级或填白。

本轮显示真实转换对象的观察最大总墨量、矢量颜色和转换像素计数；不是叠印整页 TAC 的计算，也不是印厂容许上限。色彩模式、所选 ICC 文件名及其精确字节 SHA-256、渲染意图、黑点补偿与 PDF/SVG 的各自 SHA-256 进入本次报告和候选清单，核验时交叉检查。用户变更模式或文件会清除旧校样确认；项目更改禁止下载旧快照。自校验不等同真实签名；请使用独立渠道提供的清单摘要核验收到的 ZIP。

## 实测尺寸口径

旧 RSC 和 150010 的结构报告显示原参数和实际展开折线基准。没有有效用户实测样本时，**不提供估算成品内/外尺寸**。同纸厚、同工艺的样本有效才显示根据样本差值估算的内外尺寸，范围明确；样本工艺、纸厚或范围改变时撤销估算，原刀版仍然按实际几何输出，并提示重新校准。已核对真实二维面板基准及实际测量模型记录；不把样本估算当作当前成品的实物测量或印厂校验。

实测样本及工艺签名随交接的 review/report.json 与 manifest 核对；同样实际可编辑项目 ZIP 保留样本数据。样本可以用合成测试数据验收软件，但不能拿该数据替代生产客户样本。

## 独立验收证据

合成 ICC 明确为测试专用，ICC SHA-256：
526b2cb67b6650a1b05770c32963ae06bdcf019f6d867f08c1ea29e2d01bcbe0。
Chromium 从真实交接入口选择该 profile、试验缺失与无效 ICC、生成并下载 actual ZIP，独立 pypdf 从实际 PDF 对象读取、解压 ICC stream，实算 SHA-256 完全相同；四通道 ICCBased 真实 PDF、无 RGB paint、无虚假 PDF/X 标识。实际 PNG 转换后为四通道像素，大小未变。使用本机原生 LittleCMS 参考独立核对三种矢量色及一个四通道图像样点，最大差不超过 2 个 8 位等级。

实际 Ghostscript tiffsep 以相同测试 ICC 输出青、品红、黄、黑四张独立分色版（非图文截图、非结构刀线），相应样点：

| 真实印刷图文样点 | Ghostscript C,M,Y,K (0–255) | 原生参考 |
|---|---:|---:|
| 红色多边形 | 5, 215, 195, 24 | 6, 215, 195, 24 |
| 蓝色矩形 | 203, 157, 6, 27 | 204, 157, 7, 27 |
| 绿色 Bézier | 200, 22, 125, 73 | 200, 22, 125, 73 |
| 橙色 PNG | 3, 72, 223, 15 | 3, 72, 223, 15 |
| 未绘制区域 | 0, 0, 0, 0 | 0, 0, 0, 0 |

分色版按 144 dpi 渲染测试，图文区域使用真实 PDF；不表明实际印刷机、纸张、墨量限制、色差或 PDF/X 通过行业认证。输出限于受支持不透明图文、受控渐变和 clipping；透明、混合空间、专色与复杂工艺另行验证，禁止冒称完成。真正印厂 ICC 必须由用户/印厂选择；合成 profile 不随网站公开 assets 分发。

## 复验

```sh
node tests/v88-handoff-icc.mjs
node tests/v88-handoff-icc-browser.mjs /path/to/chromium tests/fixtures/cmyk-v88-synthetic-test.icc
python tests/v88-handoff-icc-verify.py
node tests/v88-handoff-dimensions.mjs
node tests/v88-handoff-dimensions-browser.mjs /path/to/chromium
```

第一个为明确标注的接口合同测试，不能替代实际浏览器与独立原生 PDF/LCMS/Ghostscript 核验。独立 Python 测试使用 pypdf、Pillow、liblcms2、Ghostscript。Ubuntu 官方包 [python3-pypdf](https://packages.ubuntu.com/noble/python3-pypdf) 可用于 CI；实际测试执行环境的版本可能不同。
