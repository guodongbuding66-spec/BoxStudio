# V89 技术编码单黑及留白四色挖空（明确选择）

## 操作

盒型编辑器 → 生产工作台 → 下载/拼版生产 → 印刷图文 → 用户本机的 CMYK 输出 ICC → 可选「技术条码/二维码采用单黑 K」→ CMYK PDF 与转换报告 JSON。单盒生产交接包通过同一引擎及已注册图文源稿。选项默认不勾选。ICC 仍仅在当前本机导出对话框内存中使用；选项不是编辑图元、自动变更项目色值或保存 ICC。切换选项使之前报告失效。

## 文件及分色

- 在 V86 已配准源 SVG 中，仅已注册的原生 `generated-code`、`barcode-qr-group` 的编码生成器明确标记 background / qr-background / module / label / frame / divider 角色。不是按颜色或图形形状推测条码；用户自行绘制的黑色、图片中的条码、导入 SVG 中的码、普通富文本不会被替换。
- 不透明模块、转曲可读标签、原组合边框和承载框是原生 PDF `0 0 0 1 k/K` DeviceCMYK；旧组合的灰色分隔线为 17% K，明确零 CMY。整块已绘制的白底（含条码中的空格、四周留白、QR 背景）是直接 `0 0 0 0 k`，技术墨色绘制启用原生 ExtGState `/OP false /op false /OPM 0`，不是白墨、叠印或整页白底，因而会挖掉下层四色墨。普通图文在所选 ICCBased 色空间内由同一 LittleCMS 引擎实际转换，其几何和颜色没有被替换。
- 校验原生角色、墨色、几何类型、背景尺寸必须对应实际注册报告。缺失或伪造角色、剪出边界、未验证透明图元等阻断；不静默回落 RGB、不把普通黑色改为 K。额外对实际绘制后的对象做带剪裁的保守包围盒核验：如果之后绘制对象可能遮挡任一编码留白则阻断。若出现保守误报，调整元素位置或层序而非强行覆盖。保持源对象顺序和同一注册 0°/90° 拼版变换。
- 报告记录 `technicalCodesKOnly`（布尔值）、`technicalCodePolicy`：`mode`、实际对象数、版位数、印出的对象数、各对象 knockoutRects/moduleRects/outlinedLabels/frameStrokes/dividerStrokes、明确叠印关闭及留白挖空、设备色空间、RIP 条件和限制。原 ICC 最高观察总墨量统计依旧仅代表 ICC 转换样本；`maximumObservedPaintTotalInkPercent` 同时考虑直接 K100。均不是印厂纸材墨量上限。
- 当前混合 DeviceCMYK + ICCBased 4 通道，PDF 1.7，无 OutputIntent，**不是 PDF/X**。没有物理设备测量，也不承诺任何实际 GS1 / ISO 15416 / ISO 15415 等级。

## 独立分色时必须核对设备配置

设备空间中的 `0,0,0,100%` 是实际文件原始作色值，不是保证所有打印链保持该值。印厂必须让设备 CMYK 的默认输入条件和目标输出 ICC 一致，或采用经验证的保数分色方式，禁用重新分色及强制叠印（不影响印厂用真实目标 ICC 处理普通 ICCBased 图文）。如果改变输入 profile / 输出 profile、二次转换或 RIP 的叠印政策，设备空间的单黑及挖空可能被改变。独立 Ghostscript 用相同测试 ICC 作为 `-sDefaultCMYKProfile` 和 `-sOutputICCProfile` 时，真正的分色 TIFF 模块 C/M/Y/K 为 0/0/0/255，留白 0/0/0/0；只改输出 ICC、留下不同默认输入 CMYK 条件的独立根交付测试，同一个 K100 像素变为 109/129/133/168。这是需要设备配置核验的直接证据，不是通过改 PDF 标签保证任意 RIP 能保持数值。该测试 ICC 是 CC0 合成测试 LUT，不是推荐或验证过的印厂生产 profile。

留白是露出承印材料的零墨区域；有色纸、透明纸、白墨底版、印刷网点扩大、墨色密度、套印、裁切、二维码反差都会改变可读性。当前软件不生成白墨版来保证纸白。印厂须进行实物码等级/扫码、尺寸、留白、目标色域、线宽补偿、纸材与喷墨/胶印工艺核对；不能从屏幕或电子测量宣称任何真实物理等级。

## 复现

在仓库根目录运行，使用原生真实图文（单张 + 4 联 90°）：

```sh
node tests/v89-technical-code-ink.mjs
node tests/v89-technical-code-browser.mjs /path/to/chrome-headless-shell
python tests/v89-technical-code-plates.py
node tests/v89-technical-code-scan.mjs
```

需要原仓库 npm 依赖、Chromium/headless shell、Python Pillow/pypdf、Ghostscript。测试只使用仓库的 CC0 合成技测 ICC `tests/fixtures/cmyk-v88-synthetic-test.icc`。执行顺序保证独立验证覆盖实际浏览器下载的 PDF，而不只是模型。独立 pypdf 确认选定 profile SHA、ICCBased 四通道、直接 DeviceCMYK 原始操作及显式 OP/op/OPM、实际矩阵。Ghostscript tiffsep 以 254 dpi 实际分为 C、M、Y、K 四个灰度通道文件，逐点核对 code100%K、quiet zone 四色零墨、装饰 17% K、其余黑蓝红色实际分色与缺省 ICC 路径一致。ZXing WASM 解码真实 K 版裁图，而非重新生成的编码；支持测试的源内容 ABC123 (Code39), BOX123 (QR), KONLY-128 (Code128), KONLY-QR (QR)。每张每个版位独立解码。PNG 是电子版验证证据，不是实物印刷扫描。
