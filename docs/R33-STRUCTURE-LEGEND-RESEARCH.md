# R33 刀线识别、移动审样与真实折叠
本轮先查阅公开工作流，不复制任何商业刀版/图案/代码，不判断登录后不可观察的编辑器。
- [包小盒导出帮助](https://help.baoxiaohe.com/archives/776/)把印刷图和结构图分开，并在图例中解释刀线、折痕和出血区。
- [包小盒 3D 预览](https://help.baoxiaohe.com/archives/767/index.html)说明设计与立体同步及独立预览。[Pacdora 国际版 0427](https://www.pacdora.com/tools/fefco-0427)说明尺寸、材料、3D 视角与闭合结构。公开描述不代表实际夹层/胶合/承重已验证。
- [WCAG 2.2 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)：色彩之外还需可识别的信息。旧工作台原生刀线的压痕和胶线都用普通虚线图例，但真实预览用不同节奏；中文短标签也不足以对照实际 CUT/CREASE/PERF/GLUE 工艺代码。
- 界面方向：真实原生图例以英文加工类型、中文短标签、线型（不是只有色彩）和当前边数分组；虚线、双间距等与实际预览一致；加单色查验显示，明确只影响界面而非生产文件。简化旧结构预览若未绘出血则明确标识，不伪造线。移动端保持控件 44px 目标、清晰标签与可换行组合。折叠播放回归检查真实中间态、方向、完成态与 2D 选择关系，不把虚拟时钟当作真实视觉测试。

## 实测与限制
- 39 款真实可计算默认盒型逐一读取原生加工边：没有一款默认包含 PERF；19 款有 GLUE。因此图例为 PERF 显示 0 条是诚实状态，不宣传新盒型。另在独立的 glued-tray 原生文档副本中添加一条真实 PERF，结构检查零错误零告警、不修改原文档。实际 SVG 原生 PERF path 及 DXF PERF layer 存在，浏览器 1280/390 两视口的实际 native SVG 和图例计算线型、颜色、1 条计数、单色保留路径全部通过。该合成稿不代表额外量产盒型或实体认证。
- 实际 /box 1440/390：RSC 四种加工线 24 CUT / 6 CREASE / 0 PERF / 1 GLUE；单色与彩色恢复仍保留相同 d 路径及各自线型。无效尺寸原生计数变为 —，不借用隐藏旧预览。实际宽高目标：桌面单色按钮 70×36px，手机 70×46px，无水平溢出。真实改尺为 360×240×95 mm，选择 3D 再进入本项目唛头，仍是原尺寸。34 实际桌面/手机断言，零 pageerror。
- 独立 eaa2635 公开基线与当前 38 款有效默认结构的 114 份 SVG/PDF/DXF SHA 相同；第39款未验证自动底仍同样拒绝。实际用户工作台下载的白色 BC6.5 mm RSC 360×240×95 internal 三文件再次与精确基线原生导出 SHA 全相同。
- V49：旧 Chromium 虚拟预算命中超时，DOM 仍在逆向 22.002% 运行；未改折叠引擎。墙钟复跑原检查桌面和手机 PASS，实际采样分别 50→37→0、50→32.67→0，方向正确、中间态单调、终态停止。并发软件渲染有约15秒实际帧阻塞的证据，因此墙钟 endpoint 检查等待上限 30 秒而不是旧10秒，保留实际端点/方向/中间帧断言，并在掉帧时从真实速度/时长控件验证第二次慢速过程。不以等待时间代替真实动画。V59 旧测试还持有被重绘替换的 rail 元素，当前 3D 按钮已 active 却误超时；改为每次重新查询当前 DOM，原尺寸→3D→Marks→简洁/专业→输出检查两视口全通过。
- 复跑：node tests/v49.mjs；node tests/v59.mjs；npm run build；node tests/v114-dieline-legend-browser.mjs "$CHROME" dist；node tests/v114-perf-legend.mjs "$CHROME" dist。旧脚本使用原 v49 / v59_e2e_server.py 启动，再 node tests/v114-structure-browser-runner.mjs v49|v59 desktop|mobile "$CHROME" /tmp/result.html。所有内容仅屏幕核查，不声称生产 PDF/DXF 加工线绘制规则已更改。
