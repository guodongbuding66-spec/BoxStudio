# V93 同源四格式刀版包 · 独立加工矢量 / 尺寸校样

## 开发前公开参考

- [Pacdora 刀版生成器](https://www.pacdora.cn/tools/dieline-generator)：公开页面将参数化尺寸、纸厚和多格式刀版下载组合为高频操作，提供 AI、PDF、DXF。不推断登录/收费页面功能或复制其资产。
- [Esko ArtiosCAD 保存与导出设计](https://docs.esko.com/docs/en-us/artioscadenterprise/18/userguide/en-us/common/ac/topic/UG1_Introduction_id307532UON27.html) 将导出定义为当前设计快照的跨格式转换；BoxStudio 用同一个已应用的结构记录生成四格式，不让不同时间的独立下载造成尺寸不一致。
- [Adobe Illustrator 格式说明](https://helpx.adobe.com/illustrator/desktop/get-started/learn-the-basics/supported-file-formats-in-illustrator.html) 与 [AI 保存说明](https://helpx.adobe.com/illustrator/desktop/save-and-export/export-files-to-different-formats/save-artwork-in-illustrator-ai-format.html) 区分 AI 专用编辑数据、PDF 向量、JPEG 栅格。这里 AI 仅 PDF 兼容，不冒称 Adobe 私有可编辑数据，且 JPG 是尺寸电子核对稿、不是生产矢量或印刷 DPI。

## 界面与实际文件

旧版单文件 `AI/PDF/DXF/SVG/GLB/JPG` 下载保留。在结构页右侧文件格式、设计工具 → 刀版文件下载，新增 **四格式刀版 ZIP · 同源校验**。实际尺寸图可缩放预览；清楚分别显示画板毫米、实际裁切外接范围、真实加工线数及原生曲线数、JPG 实际像素大小（1400、2800、4200 长边可选）。允许选择已经应用并经过软件检查的结构，未应用 CAD 草稿、无有效 cut、真实加工线超出画板、无效孔、专色名无效等失败关闭。需核对结构提醒后才能生成候选；生成前后再次比较结构指纹，期间实际几何或设置改变不会下载旧校样。无新项目保存、无变量与图文泄漏。

ZIP 中的四份实际文件：

- `dieline.ai`：PDF 兼容，同一份实际矢量 PDF 的字节。无 Adobe 专有编辑数据。
- `dieline.pdf`：真正 CUT/CREASE/PERF/GLUE 加工矢量，原毫米转换，尊重合法自定义专色名。
- `dieline.dxf`：明确 `$INSUNITS=4` 毫米，实际直线、原生 ARC 或 SPLINE。不混入 Safe/Bleed 辅助线。
- `dimension-proof.jpg`：同源真实结构和画板/面板外接尺寸，电子核对稿，不用于开模。

另带 README、manifest.json 与 manifest.sha256（逐文件 SHA/长度）。不包括项目名、印刷图文、客户变量/资产。可在同一界面核验收到的四格式 ZIP 和可信独立清单摘要，核验仅在本机，错误或改动阻止，不冒称签名、物理试样或印厂审批。仅受支持的合法结构专色名称，拒绝隐式改名与重名；其他格式单独入口保留。斜壁纸托的底部折线、理想上口和理想竖高单独标示，非实测内外尺寸。

## 验证

`node tests/v93-dieline-bundle.mjs`；`node tests/v93-dieline-bundle-browser.mjs /path/to/chrome-headless-shell`；`python tests/v93-dieline-bundle-verify.py`（pypdf、Pillow、Tesseract）。实际浏览器下载的原生 AI/PDF 完全同字节、PDF MediaBox 496×156.5mm、17条加工线 4 段原生曲线、DXF 13 LINE +4 ARC、实际 JPG 4200×1739px；独立 OCR 读取 496 mm、496×156.5 mm 及面板60.5×120.5 与160.5×120.5（数字校验）。实际收到 ZIP 验证、提供错误独立摘要拒绝、陈旧结构验证、390px 实机及新斜壁纸托实际四格式验收。物理纸张、刀模、设备套准和成品实样必须独立验证。

最终组合验证包括实际新斜壁纸托：底部理想折线 160×110 mm，竖高45 mm，理想上口192×142 mm；实际 PDF MediaBox 303.51977×253.51952 mm，36 条矢量加工路径；实际 DXF 28 条 CUT 与8条 CREASE，独立重建出单一28节点闭合 CUT 环；实际2800×2482 JPG 的独立 OCR 读取画板303.52 mm及底面160×110。斜壁纸托的理想几何报告同实际生产交接相绑定，零外张参数保持相同底/上口及90°壁面；修改已校样的托盘理想尺寸拒绝。最终模型20、实际浏览器15检查通过，含新接收核验及缩放。数字核对不等于模切、糊角、纸厚及工厂试样。
