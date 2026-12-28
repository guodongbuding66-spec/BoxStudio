# V90 生产交接：同源真实开窗图文与原生 CMYK 透明组

## 开窗实际图文

保留第八轮可独立生产的开窗结构 SVG/PDF/DXF 及可编辑项目 ZIP。第九轮另支持经本轮严格原生路径验证的 **实际 0 mm 外延** 独立印刷图文 SVG/PDF 和适用的结构拼版。实际窗孔使用源 CUT 闭合环的偶奇剪裁，从同一个毫米图文源与独立结构刀线配准；没有白色遮挡或整页光栅化。本轮未承诺所有外形已完成精确外侧轮廓、外扩印刷出血、任意 CAD 洞形重构、局部工艺板或旧合并印刷路径。对未验证图文、重要文字/编码穿越窗边、出血或工艺明确阻断，非关键图元经过软件剪裁提醒仍应人工核对。

实际交接候选将结构窗参数和用于实际 SVG/PDF 裁切的报告绑定：`physicalWindowV89` 记录原始结构，`physicalWindowV90` 记录真实验证孔路径、面板、毫米界限、圆角、0 mm、偶奇规则与刀线闭合段数。候选 `windowArtworkV90` 必须与两者一致；PDF 报告必须与 SVG 原裁切一致。旧结构候选继续可核验；错误报告或变化后的旧候选不能下载。

验证：独立实际原生 SVG/PDF 交接模型 9 项；真实浏览器下载 11 项，实际下载 SVG 使用透明 Canvas 采样，窗孔 alpha=0、印刷墨区 alpha=255。独立 pypdf 实际 PDF 内容包含原生 W* 剪裁，Ghostscript PNGalpha 实际渲染同样窗孔 alpha=0，未画区域透明。高分辨率 1100×800 半透明 PNG 的同一开窗项目再真实浏览器下载 ICCBased CMYK 透明 PDF，独立 Ghostscript 过程分版：窗孔 C/M/Y/K=(0,0,0,0)，外部真实印刷墨区=(101,167,112,35)；空白=(0,0,0,0)。同一项目的另一面原生 QR 同时选择独立单 K：完整 QR 范围内三个 CMY 分色像素全部为无墨，K 版实际包含 0–255 灰度值且 ZXing 从实际 K 版成功解码 WINDOW-TEST-009。这证明三项功能在同一实际候选中的组合路径，不是独立效果图。

## 原生 ICCBased CMYK 透明

在原有 CMYK ICC 文件、渲染意图、必要约束上，新增显式开启原生 CMYK 隔离透明组（未勾选仍为 R8 旧不透明模式，含透明对象将阻断）。使用真实 LittleCMS 目标配置；PDF Page + source Form 透明混合组定义为同一精确 ICCBased N4。支持已核验 Normal 混合、有恒定透明的对象、原生图像软遮罩、已核验渐变透明和隔离对象组，不将整张印张改成白底图像。透明组非 sRGB 混合颜色等价，或实际印厂色彩保证。保留明确 RIP 已选择目标 ICC、同目标设备值映射及原生透明支持条件。旧单黑技术码为显式独立选项，保留技术墨色与零墨挖空；必须印厂核对分色及实物扫描，而非软件物理等级或 PDF/X。

图文交接报告和 PDF/源 SVG 摘要绑定 `nativeCmykTransparency`、实际 ICC SHA 与 `cmykTransparencyPolicy`（原生正常混合、隔离 Page/source、无组 knockout、不展平、软遮罩/透明对象计数等）。开关变更清空候选确认；旧包缺字段等同原不透明政策。检查清单明示原生隔离透明组与实际印厂打样警告。

真实浏览器交接 10 项，独立 pypdf 验证从实际下载的 CMYK PDF Page/Form 上同一 ICC SHA、隔离透明组、实际原尺寸图像 DeviceGray 软遮罩；Ghostscript 同一输入/输出 ICC 逐点四个通道验证，与本地原生 LCMS 的 CMYK 通道 Normal 组合预期逐点匹配（8 位小量化误差）：

| 图文位置 | 过程 C,M,Y,K (0–255) |
|---|---|
| 不透明蓝色 | 203,157,6,27 |
| 蓝底红色 50% alpha | 104,181,109,24 |
| 蓝底红色 25% alpha | 153,169,58,26 |
| PNG 完全透明角落 | 203,157,6,27 |
| 纸上 25% 红色 | 1,51,53,6 |
| 空白纸 | 0,0,0,0 |

另 15 项隔离接口合同仅测试字段和防篡改，不代替真实 PDF。以上只用 CC0 合成测试 ICC，不是生产印厂 ICC 验证；即使电子分色符合，实物纸张、套准、墨量、纸白和设备输出需印厂验证。

## 复验

```sh
node tests/v90-handoff-window-artwork.mjs
node tests/v90-handoff-window-artwork-browser.mjs /path/to/chrome-headless-shell
python tests/v90-handoff-window-artwork-verify.py
node tests/v90-handoff-window-artwork-scan.mjs
node tests/v90-handoff-transparency.mjs
node tests/v90-handoff-transparency-browser.mjs /path/to/chrome-headless-shell
python tests/v90-handoff-transparency-verify.py
```

候选 ZIP 的 SHA 自校验并不证明发送者身份。需可信独立渠道给出摘要及所选印厂输出 ICC，接收方仍应独立验收。
