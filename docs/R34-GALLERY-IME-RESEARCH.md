# R34 中文盒型搜索交互研究（2026-12-28）

用户要求先研究，再升级。基线为已发布 6a133977 (V1.14.0)。

| 公开证据 | 由此提炼的交互优点 | BoxStudio 验收 |
|---|---|---|
| [包小盒官方 AI 插件指南](https://help.baoxiaohe.com/archives/2235/) | 关键词和分类入口并存；点击指定盒型后直接预览刀线、独立尺寸表单 | 混合中英文搜索和已选分类、收藏、配置不互相干扰 |
| [Pacdora 国际版 Dielines](https://www.pacdora.com/dielines) | 模型库→选择模型→修改尺寸→下载；按用途、结构筛选减少操作 | 搜索过程中不产生假零结果；只在候选确认后更新真正可计算的结构数 |
| [MDN keydown](https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event#keydown_events_with_ime) 与 [InputEvent](https://developer.mozilla.org/en-US/docs/Web/API/InputEvent) | IME 是浏览器输入行为；组合键可能发生在 compositionstart/end 边缘，需识别 isComposing 和 229 | 候选期间保持上一提交结果；Escape 交给输入法，普通 Escape 只清除搜索；一次确认只刷新一次 |
| [CDP 输入协议](https://chromedevtools.github.io/devtools-protocol/tot/Input/#method-imeSetComposition) | 原生 Chromium 输入合成可验证，比直接赋值 DOM 更接近真实输入 | 对桌面/窄版触摸输入框进行组合输入、取消、确认及真实结果/计数测试。非 Windows 拼音候选窗口实测，不声称已验证 OS 候选键行为 |

已发布 R33 的视觉规格延续：20px 原创线图标、2px 蓝色焦点、12px 辅助文本、44px 清除及分类按钮，统一深灰/蓝/白；候选阶段保持卡片 DOM 与 aria-live 计数不变，避免候选更新时抖动或读屏反复播报。不增加装饰、品牌资源或第三方依赖。竞品资料为公开官方说明，未验证登录后 IME 行为，不宣称竞品同样实现此机制。

## 实测结果
- 基线 Chromium 159.0.8154.112：在 Mailer 的8款真实模型上输入中间候选 `wa`，立即错误地缩为 1 款（hinged-three-wall-box）、一次卡片栅格重绘；事件记录为真实浏览器 compositionstart / compositionupdate / input(isComposing=true)。
- 修正后 1440×960、390×844 各12项、合计25项通过（含全局无运行时异常）。两次候选 `wa` / `waleng` 都保留8款、各分类数、状态提示和卡片 DOM 不变（0次重绘）。正式提交 `瓦楞` 后匹配三个指定结构且只重绘1次；CDP取消候选保持原查询、焦点、结果及重绘次数。组合 Escape 和229 fallback 用事件边界测试、普通物理 Escape 保持既有语义；全角编号、收藏、结构对照、2D视图、当前纸盒项目保持。CDP compositionstart/interim input 为 trusted，compositionend 由浏览器产生，当前CDP版本报告非 trusted；不引申到操作系统候选窗。实际 Windows Microsoft Pinyin 候选面板尚未验证。
