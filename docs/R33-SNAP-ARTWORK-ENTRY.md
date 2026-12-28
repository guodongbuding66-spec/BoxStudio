# R33｜精确吸附与实际编辑入口验收

基线：已发布 V1.13.0，`eaa2635c483293b597be586504d773b63d36befc`。先核对公开设计资料与既有逐页调研，再建立独立浏览器证据；不获取、复制商业网站的图标、代码或素材。

## 对标研究（先于改动）

| 可公开核验的来源 | 借鉴原则 | BoxStudio 验收 |
| --- | --- | --- |
| [Adobe Illustrator — Work with Smart Guides](https://helpx.adobe.com/ca/illustrator/desktop/measure-and-align/grids-and-guides/work-with-smart-guides.html) | 仅在靠近实际锚点时显示临时参考线；边缘、中心与 X/Y 位置反馈可区分，结束动作即清除。 | 不以是否存在空的 SVG 参考线容器作为成功；X、Y 必须各有对应实体线，线坐标与目标实体边缘一致。 |
| [Adobe Illustrator — Smart Guides options](https://helpx.adobe.com/uk/illustrator/desktop/measure-and-align/grids-and-guides/smart-guides-options.html) | 吸附可配置容差、可临时关闭；参考线、网格、对象坐标是不同的专业操作。 | 按真实 CSS 像素测量当前画布，六像素是 BoxStudio 的既有契约，并非声称竞品阈值也为六像素；同一毫米间距在两级缩放下应跨过容差。Alt 临时绕开吸附，不移动参考对象；本轮网格关闭，不主张已单独实测开启网格时的组合行为。 |
| [包小盒官方功能更新](https://help.baoxiaohe.com/archives/155/index.html)；[文字编辑帮助](https://help.baoxiaohe.com/archives/713/) | 智能吸附及选择组的对齐、属性集中显示；排版字号、字距、工艺集中编辑，旋转有邻近角度吸附。 | 参考对象仍保留混合字体、局部颜色与按像素微移；吸附只提交移动对象坐标，真实撤销、保存/reload 后仍可导出。 |
| [Pacdora 公开包装设计介绍](https://www.pacdora.com/resource/packaging-design) | 图文可读性、字号和材质的跨视图一致性。 | 真实纸盒尺寸输入、配色、图片、预览、预检、生产文件是一条连续业务链，不把过时的隐藏 DOM 控件算作功能可用。 |

页面层级、字体、图标一致性、右属性栏与 44px 触控入口继续遵循早期 R13/R30 的实际公开页面量测和原创 BoxStudio 设计系统。本轮重新查阅公开帮助，不声称取得登录后的精确动效、字体数值、像素级 UI 或完整功能；不绕开对方登录。范围是稳定真实操作与可度量的对齐/图文链，不宣称完全超越通用 Illustrator/CDR。

## 已发布版本的真实失败（修复测试前）

- V77 在 1440×960 浏览器中：展开画布 240×180mm，实际 SVG 845.328125×634 CSS px。真实 ArrowRight 将 rich.x 从 20 移到 20.265mm，右侧目标 170.265mm。旧测试写死拖往 172mm，实际水平间距 `(172-170.265)*845.328125/240 = 6.111018 CSS px`，已超过 6 CSS px。旧测试因空 wrapper/仅有 Y 线（80mm）而判定“显示参考线”，实际 X 不吸附，确实提交 x=172；旧相邻边断言失败。这不是需要扩大生产容差的证据。
- V76 desktop：历史全入口脚本前两项（本地 UI 字体、当前盒型）通过，随后 TypeError: Cannot set properties of null (setting 'value') at artwork-live.js:14:89。现有 V83 参数控件以 `[data-v83-structure-controls] [data-size="length"]` 管理真实输入、预览与提交，移动端要先打开真实参数面板。原 0427 模板已具有四个实体插孔，旧组合图文生产 PDF 为保护印前准确性拒绝该结构；旧工作流需保留这种拒绝，同时在具有同一 lid 编码组和 base 印刷面的无孔 mailer-150010 上保留真正的遮挡拒绝和正常生产成功路径。其他历史测试种子仍为 0427。
- Ubuntu 的系统 pip 错误 externally-managed-environment 不能绕过系统保护。两份历史工作流使用带固定独立渲染器版本的 Python venv，不跳过既有 PDF、SVG、二维码、图像、字体证明。

## 复核方式

```bash
node tests/v77-workbench.mjs "$CHROME"
python3 tests/v77-snap-native.py
# 另起同一仓库的专用测试服务器（8795），再运行：
python3 tests/v65_e2e_server.py
# 从另一终端：
node tests/legacy-browser-runner.mjs live desktop "$CHROME" artifacts/v65-screenshots/desktop-full-entry.html
python3 tests/assert-browser-result.py artifacts/v65-screenshots/desktop-full-entry.html live
node tests/legacy-browser-runner.mjs live mobile "$CHROME" artifacts/v65-screenshots/mobile-full-entry.html
python3 tests/assert-browser-result.py artifacts/v65-screenshots/mobile-full-entry.html live
```

V77 输出 `artifacts/v77/snap-proof.json` 记录真实可信指针事件、SVG 尺寸、缩放、每轴实际屏幕距离、显示参考线、提交/未吸附毫米值；`snap-native-results.json` 由与 BoxStudio 独立的 XML 和 PyMuPDF 读取真实下载的 SVG/PDF。生产吸附阈值、导出安全策略没有因历史测试而放宽。

### 实测量化记录

- V77 低 63%：SVG 2.388346/2.388281 CSS px/mm；高 123%：4.656055/4.656076 px/mm。相同 1.674799mm 间距在低缩放实际约 4.00005/3.99991 CSS px，真实 X/Y 双线；高缩放约 7.79793/7.79801 CSS px，不吸附。+3、+9 与 Alt 绕过均经过实际鼠标指针事件，七组手势；吸附坐标 170.265、64mm 精确，未吸附时最大坐标舍入误差小于 0.0004mm；一次撤销、真实页面 reload、纸盒独立编辑历史、富文本文字及微移均核对。
- 真实 UI 下载：SVG 11,153 bytes，PDF 24,227 bytes。独立 XML 读取矩形 [170.265,64,190.265,74]mm，PDF PyMuPDF 原生矢量四边最大误差 0.000238631mm；PDF 独立确认 7 个紫色与 3 个深色字形矢量填充，SVG 不含界面参考线，物理页面单位准确。58 张文字预设（全部 24 个历史 ID 包含在内）均实际分页验证。
- 原 V77 模型 212 项断言；既有独立 600dpi SVG/PDF 对照 9 份均通过。
- V76 1280×900：30 项真实编辑/生产检查全部通过。本地字体、真实尺寸字段+10mm、撤销、面色、PNG 的 2D/3D 图文、遮挡编码拒绝、移到安全印刷面、唛头、3D、预检、实际 PDF 40,012 bytes、9 个对象，无浏览器/共享运行时错误。独立 HTML 结果检查通过。
- V77 完整浏览器 78 项 PASS（1440 桌面、1024 笔记本、820 平板、390 手机布局及材质控件），含实际可编辑文字预设插入、原 GLB/四格式下载、导入图片吸附/CAD 及上述七组严格手势；无浏览器和共享 UI 运行时异常。实际下载的原生 SVG/PDF 独立复核同次通过。
- V76 390×844：32 项完整真实工作流和独立 HTML 结果核验 PASS，移动端真实尺寸抽屉/返回画布及对象属性额外通过；无浏览器/共享运行时错误，PDF 同为 40,012 bytes、9 个对象。旧四插孔结构普通 PDF 拒绝与真实编码遮挡拒绝均未放宽。
