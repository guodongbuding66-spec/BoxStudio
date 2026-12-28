# V91 真命名专色墨版 / 叠印与挖空

## 使用方法

盒型编辑器 → 生产工作台 → 下载 → 拼版生产 → 印刷图文与刀线配准 → 选择本机印厂指定 CMYK ICC →「命名专色 / 叠印」。单盒生产交接包同样提供这组控件及独立图文 PDF。默认无专色，延续已有 ICC 图文。此功能本次导出专用，不修改正在编辑的 RGB 图稿、项目、层序、历史记录或结构墨名。

1. 从当前**已通过配准的实际对象**选择明确对象（显示真实 ID / 类型 / 所属面）。允许单个原生填色轮廓、形状、线条、原生路径及可编辑复合路径。复杂素材、图像、文字、技术码、局部工艺对象不提供；若实际绘制内容并非单个原生实色几何，导出进一步阻断。
2. 添加对象，填写真实墨色名（英文 ASCII，允许数字、空格、连字符和下划线，1–32 字符）、网 tint（大于 0 且 ≤100%）、明确 100% 墨色的 CMYK 替代色（0–100% 四个值，必须可见）、叠印（默认不勾选 = 挖空）。同名油墨要求相同大小写与替代 CMYK，最多 8 个命名墨色 / 100 个指定对象。禁用 CMYK/All/None、常见刀版/加工/特种墨保留名；还校验本项目自定义结构刀线墨色，避免同名 RIP 混淆。
3. **整对象**原本已有的填色及描边几何均采用所选专色的同一 tint，不推断 RGB 色号对应油墨、不只替换局部 RGB、不新增描边或实物墨配方。要分别指定填色、描边或不同墨色的区域，应先在设计中分成独立原生对象。层序保持原样：后画的普通图文（或技术码）会挖掉相交处未指定的专色。
4. 下载实际 CMYK + 命名专色原生 PDF、转换报告（或单盒交接 ZIP）。RGB SVG/屏幕图文核对图仍是原始注册 RGB，不是叠印软打样；RGB 原稿 PDF 明确不含本次专色。必须在实物生产前核对实际色版、油墨、叠印、印刷介质和 RIP 配置。输入改变时立刻失效旧报告/下载；输入完成后重核对，不在逐键输入时阻塞。不存在静默转普通四色、伪造专色、或自动改图稿。

## 原生 PDF 结构

- 每个明确命名墨色创建实际独立颜色空间：
  `[/Separation /Brand#20Orange [/ICCBased n 0 R] m 0 R]`；该 ICC stream 为用户选择的 exact CMYK profile（SHA-256），`FunctionType 2` 的 Domain [0 1]、C0 [0 0 0 0]、C1 为用户所给 100% CMYK 替代值，N=1。每个真实绘制 `cs/CS`、`scn/SCN` 使用单通道 tint，不替换为四通道假专色。名称精确编码为 PDF Name（空格 #20），真实分色器识别名称。
- 专色对象明确 `OP=true/op=true/OPM=0`（叠印）或 `OP=false/op=false/OPM=0`（挖空）。所有其它普通 ICC 图文及技术 K 也明确叠印关闭，防止继承图形状态。叠印保留先前其它墨色；挖空清除该处其它未指定墨色。不自动补漏白、陷印或重新排序。
- 使用已配准原始 SVG 的实际毫米坐标、原生路径/三次 Bézier/奇偶复合路径，以及同一真实拼版矩阵、相同已注册源 Form。源 ID 必须精确指向本人的唯一注册对象；实际叶图元必须匹配对象类型（并为单一不透明实色几何）。正出血复用同一对象于真内外剪裁分支，数量严格核对；未生成新墨色刀线或伪造结构。
- 原生真实开窗使用 V90/V91 真奇偶路径 clip，不是白色模拟。严格校验正出血公式、内核/外偏移/外带实际 SVG clip、每个对象对应内外剪裁链、实际 PDF 已发出的各剪裁次数。窗口废料无墨区（0 mm 为整个孔、经验证正出血为真实腐蚀后的废料内核）所有普通及命名墨版均无墨。外扩只保留已创作图文，不自行延展。刀线 PDF/DXF 仍独立。
- 技术条码、QR 单 K 可共同使用：实际原生 DeviceCMYK K100、留白零墨，明确挖空底层普通及专色。保留本机同目标配置下的实际电子分色、电子扫码验证，不承诺实物 ISO/GS1 等级。
- 此版专色功能**只支持不透明**图文，明确拒绝与 V90 原生透明组、专色渐变、位图专色、非 Normal blend、未验证复杂遮罩及物理特种墨（白墨、光油、烫金、压凸等）组合。已有非专色 RGB/ICCBased CMYK/透明 CMYK 分支不改默认。普通不透明图文仍由 LittleCMS 实际转换。PDF 1.7 无 OutputIntent，**不是 PDF/X**。CMYK 替代色不是 PANTONE/专色实际光谱或印厂墨配方，只有对应物理专色通道的分色器才能保留真实墨版；无该色版设备会采用近似替代色。过印下的复合预览不保证准确。四色墨量统计不代表专色叠印叠加墨量及纸材安全墨量上限。

## 报告与 API

`artworkPdfFromSvgV88(result,{profileBytes,profileName,renderingIntent,technicalCodesKOnly:true,namedSpotAssignments:[{objectId,inkName,tint,alternateCmyk:[C,M,Y,K],overprint}]})`。数值为 0–1（tint>0），选择项明确布尔值。可传入 `structuralSpotNames` 以核验真实自定义结构墨名；实际 UI/生产交接依项目配置严格校验。默认 []。

报告 `namedSpotPolicy` 内有 `enabled,mode,inkCount,objectCount,placementCount,printedObjectCount,inks,assignments,alternateIsApproximate,isolatedTransparency,processOverprintDisabled,opm,sourceSvgColorMode,limitations`。每个墨色包括名称/替代 CMYK/实际指定对象数；每项包括真实 ID、sourceType、tint、替代值、overprint、实际填描指令数。源表按用户指定列表；物理份数来自已验证拼版数量；不把单次源绘制操作数与印刷实物网点混淆。

## 独立验证与复现

```sh
node tests/v91-named-spot.mjs
node tests/v91-named-spot-browser.mjs /path/to/chrome-headless-shell
python tests/v91-named-spot-verify.py
node tests/v91-named-spot-scan.mjs
```

需要本仓库原 npm 依赖（zxing-wasm），Chromium，Python Pillow/pypdf，系统 liblcms2 与 Ghostscript。真实单张、4 联 90° 模型及实际 UI 下载、真实开窗孔、单独原生形状填描/三次曲线/复合孔。独立 pypdf 核对实际 Separation/ICC SHA、替代函数、单通道 tint、原生 OP/op/OPM 及真实位置矩阵；Ghostscript tiffsep 实际输出独立 C/M/Y/K 和 Brand Orange / Brand Blue 墨版，254dpi，分别采样真实网 tint 与普通实色。对照有叠印/无叠印的真实印版，而非仅复合显示：叠印下原青色底墨保留、挖空下四色为零，多个专色叠印保留各墨版，后层普通墨清除先前 spot，窗口核心以及技术码留白全无墨。实际 K 版裁图由 ZXing 进行电子解码。样例 ICC 是本仓库 CC0 合成测试 profile；仅独立电子验证，非生产推荐或物理认证。选用实际 RIP 时，输入默认 CMYK 与输出目标 ICC 一致或经验证保数分色，并配置准确同名实体墨色。

### 公开原始技术依据

- Adobe PDF Reference 1.7，§4.5.5 Separation 色空间、§4.5.6 Overprint Control：https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/pdfreference1.7old.pdf#page=265 。真实专色通道通过 tint 控制，多余未指定颜色是否清除由叠印状态决定；替代颜色只在实际色版无法使用时应用，不代表物理墨色混合。
- Ghostscript 10.05.1 输出设备规范（tiffsep 独立实际命名色输出与复合预览限制）：https://ghostscript.readthedocs.io/en/gs10.05.1/Devices.html 。独立检验用真正过程色 + 专色灰度 TIFF，不把色彩近似复合图冒称分版。
- Ghostscript 官方色彩管理文档（专色与设备输出 ICC）：https://ghostscript.readthedocs.io/en/gs10.06.0/GhostscriptColorManagement.html 。实际色版存在与否、目标色彩配置及后续重新分色可影响输出。
