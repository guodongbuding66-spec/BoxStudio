# R32 预糊原理台：触控纠错与同尺度核对
研究优先，2026-12-28。基于 R31 正式 V1.12.0。未复制第三方图标、设计、刀线、模板和代码。
- [包小盒 3D 预览帮助](https://help.baoxiaohe.com/archives/767/index.html) 说明在编辑时的实时变化和独立预览查看方式。[插件使用指南](https://help.baoxiaohe.com/archives/2235/) 将刀线预览与长宽高配置配对。[Pacdora 0713 指南](https://www.pacdora.com/tools/fefco-0713) 强调参数输入、立体查看和导出是不同环节；其预糊底的实际胶点、锁舌、闭合机制未实测，不能直接宣布生产等价。
- [WCAG 2.2 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) 默认至少 24×24 CSS px（有例外）；我们选用更高的自定验收标准，即 [2.5.5增强阈值](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) 44×44 CSS px，不宣称全站 WCAG AAA。Apple [按钮设计指导](https://developer.apple.com/design/human-interface-guidelines/buttons) 强调 44pt 命中空间、清楚的按压反馈与同组控件一致；这是原生设计参考而非网页标准的单位换算。
- R31 实际触控问题：默认按钮高度 44，宽度却根据短中文标签自然撑开。无中文字体时同一按钮成为 30–36px。无 CJK 的真实浏览器测试令旧回归阈值失败；不能仅靠为 CI 装新字体掩盖问题。
- 设计落点：角度滑杆、可直接输入的整数度数和相同作用的步进按钮；固定比例预览加理想 90° 矩形参照（可关闭），明确区别当前筒口投影、参照面积与闭合锁止。参考蓝色描边独立于底片色块，视觉层级与原画同步。按钮按压、选中、焦点状态明确，手机头部关闭按钮固定，内容内部滚动。任何错误尺寸或角度都清空旧预览，恢复起始值即可重做。原工程及生产校验保持不动。

## 实际回归记录

- 标准 CJK 字体环境下，原短标签最小宽度 46 px；将浏览器独立配置为仅 DejaVu/Liberation（不含 CJK 字体）后，原系统字体的“关闭/斜视/俯视”实际宽度降至 36/36/30 px，Arial 12px 时最小 28 px。全局设计系统还有更高选择器优先级的紧凑 36/44px 控件规则。这就是 R31 本地看起来正常、不同字体环境失败的原因，不是折叠几何错误。
- 更新后的正式入口实测 1440/390/320，124 项浏览器断言，两条入口均真实操作通过。每个视口依次切换 system-ui / Arial / monospace，9 组共 135 个控件测量，最小 46×46 px，内容无横向溢出；无 CJK 的真实独立 Fontconfig 另测 390/320 的 6 组字体共 90 个控件，最小仍为 46×46，真实点击斜视、俯视、步进及关闭成功。
- 例：160.25×92.5×125.75 mm，45° 筒口投影面积 10481.53 mm²，矩形参照 14823.13 mm²，70.71%。0° / 90° 分别为 0% / 100%，任何参照变化不修改已有面板路径。前后照片保持同尺度。
- 新的模型检查覆盖 17979 项（含原有 14315 项与新增 3664 项）；使用独立的 V1.12.0 构建核对默认结构原生 SVG/PDF/DXF 114 份摘要与第39款拒绝码，完全一致。旧自动锁底审核 288 组合 / 1545 项仍通过。此研究不采用或更改旧自动锁底的刀线、机构或生产文件。

复验方式：运行 `npm run build`，然后 `node tests/v112-preglue-study.mjs` 和 `node tests/v112-preglue-browser.mjs "$CHROME" dist`。原生输出对比可用 `node tests/v111-structure-compare-legacy.mjs "$PREVIOUS_DIST" dist`。浏览器测试自动记录每个实际控件矩形；Linux 可另以独立 `FONTCONFIG_FILE` 指定仅拉丁字体目录（如 DejaVu/Liberation），避免更改系统字体，运行同一浏览器测试。

新增可独立复现的 Linux 字体隔离回归：`node tests/v113-preglue-font-fallback.mjs "$CHROME" dist`。只使用本机既有 DejaVu/Liberation 目录，临时 Fontconfig 中先检查英文字体存在、中文字体缺失，再启动真实 Chromium，六组实际触控和尺寸测量结果写入 `artifacts/v112-preglue/no-cjk-fixed.json`。不下载字体、不修改系统、不降低测试阈值；缺少 Linux Fontconfig 或拉丁字体目录时明确退出失败，不伪造结果。非 Linux 使用通常的 v112 浏览器测试。
