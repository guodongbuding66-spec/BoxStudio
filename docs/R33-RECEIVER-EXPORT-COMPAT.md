# R33 0427 图文与原生刀线配准：历史工作流兼容

## 研究先于实现
- [包小盒官方帮助：如何导出文件](https://help.baoxiaohe.com/archives/776/)：公开说明将顶部右侧导出入口、印刷图文和空白结构文件分开；RGB/CMYK 是显式选项，刀线、折痕和出血各有定义。应保留结构与墨水的共同毫米原点，不把颜色或一张看似正确的截图当作真实裁切证明。
- [Pacdora 国际版 FEFCO 0427](https://www.pacdora.com/tools/fefco-0427) 的公开页面展示参数化翻盖盒及可下载结构刀版。在公开资料中未观察到它对四个本项目接收孔、图文透明度与原生 PDF 图层的具体内部处理；不声称相同算法或实物印刷认证。
- 现有 BoxStudio V1.13.0 的真实四插孔是结构语义，不是外观贴图。原 V0.60/V0.61 浏览器工作流仍用不能处理物理孔的 combined PDF 引擎作成功断言。R33 保留原始上传、定位、重载、面填色和 2D/3D 验收，同时明确检查旧引擎确实阻断；另用现代原生已配准 RGB 图文 SVG/PDF 与独立结构 DXF 在同一毫米原点验收。普通无孔盒旧 PDF 的位图功能也必须继续正常。
- 测试使用原创合成色块/图片、无客户图稿。不同原生输出引擎的历史兼容仅限已验证范围：现代 RGB 透明图不冒充原生 ICC CMYK 或 PDF/X，零实际出血不是默认补色/自动扩展。

## 实证和发布边界
- V54/V55：严格的历史最低稳定版本核验继续拒绝 malformed/prerelease 或不相符标题；所有其他 wiring 检查不动。真实 Chrome 1280×900、390×844 均通过原 Repair Plan 确认/撤销、Safe/Machine/Manual 制造参数和印前流程。
- V60/V61：保留原 HTML/JS 的全部功能断言。V60 在旧虚拟时钟 dump-DOM 驱动中重载后会提前结束而没有信号；两条历史工作流改为 Node24 + Puppeteer 真实时钟，严格等待原 PASS/FAIL 宿主标记和无未捕获页面错误，而不是略过重载。两视口 V60（PNG原图、360 DPI、独立 RGB SoftMask、旧无孔 JPEG/DCT 路径）及 V61（19 个面实际填色、原2D/3D/Marks操作、独立真实图文配准和无孔 combined PDF）全部通过。
- 原 V60/V61 测试仍保留演示运输信息。注册正向测试只显式选取本次自己合成的图案/填色对象作为独立测试稿，不修改原 fixture 的结构和对象，不向用户暗示可删除受保护内容以强行通过。
- 当前 `/box` 独立 Chromium 真实操作共 15 项（1440 与 390 触摸）：真实 PNG 文件输入、着色和图文画布、旧 `#exportPdf` 实际四插孔阻断提示、生产交接警告确认、真实 ZIP 下载和实际 PDF 字节核验。五个原生文件在两视口逐字节一致；零实际出血，原始数据不改。无页面错误。
- Inkscape 与 MuPDF 独立复读：每视口 98 条结构线（CUT 80、CREASE 18，4 个孔 16 条独立 CUT 边），SVG/DXF 数字 XY 完全一致，结构 PDF 最大误差 0.000770 mm。图片实际框 PDF 最大误差 0.000534 mm，原 720,000 个 alpha 像素逐字节相同、352,000 个非透明像素真实 RGB 全相同；双视口共 696 个独立 PDF/SVG 物理样点，四孔/空白仍透明、透明图案下方留存真实青绿色填色、原蓝色实像素最大通道偏差 1/255。非 PDF/X 或实物压线/印厂认证。

复跑：`node tests/v114-legacy-art-browser.mjs 60 CHROME`（61 同理）；`node tests/v114-receiver-legacy-browser.mjs CHROME [dist]`；`python tests/v114-receiver-legacy-native.py`。证据写入 `artifacts/v114-receiver-legacy/`。累计发布证明原先遗漏的 V61 注册文件和 V77 印刷证据 JSON、SVG/PDF 现在随发布证明一并上传；未关闭任何测试。
