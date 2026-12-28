# R26 真实盒型库：对照包小盒
研究先于实现：见 BAOXIAOHE-PUBLIC-RESEARCH-R26.md。原 V75 已有 2D/3D 切换、收藏与排序；在此基础上统一为真实结构引擎的原生刀线与折叠网格正交示意，保留旧收藏迁移、原入口和设计模板。
- 39 个现有可计算参数结构：38 个默认几何通过软件检查，自动锁底明确为需核验，不冒充印厂认证。
- 所有卡片输出独立实际几何或网格，按实际默认纸材、状态筛选，支持精确查找、浏览器本机收藏和最近成功生成排序。
- 配置中实时显示同一组参数的 2D 刀线与 3D 成型示意；尚不是写实渲染、物理强度或工厂生产认证。
- 89 模型检查；1440 与 390 实际浏览器共 28 个检查。实际选择 330×230×78 mm 0427，下载的 SVG、DXF、PDF 各 98 段 CUT/CREASE；SVG 与预览路径完全匹配，独立 PDF 端点最大差 0.000571 mm，DXF 端点差 0；3D 实际投影 19 面。该差异仅为数字输出。
- 复跑：node tests/v107-model-gallery.mjs；node tests/v107-model-gallery-browser.mjs CHROME DIST；python tests/v107-model-gallery-independent.py。
