# V92 快速指令 / 设计工具发现

## 开发前的公共设计参考

[Illustrator Discover panel](https://helpx.adobe.com/illustrator/desktop/get-started/learn-the-basics/learn-with-discover-panel.html) 的可搜索工具与 contextual quick actions、[Figma Actions](https://help.figma.com/hc/en-us/articles/23570416033943-Use-the-actions-menu-in-Figma-Design) 的关键词和 Ctrl/Command+K 快捷入口提供成熟参考。BoxStudio R88 已有可滚动工具架与快捷键帮助，R91 有精确间距工作台。实际缺口：桌面和触屏快速定位真实工具，不用记住工具所在的横向分组。

## 原生实现与界面

纸盒设计和独立唛头工具架均提供「指令」。键盘 Ctrl/⌘+K、中文及英文关键词、多关键词 AND、全角字符归一化、当前编辑器下原生工具列表。↑/↓ 键盘移动、Enter 执行、Esc 关闭；可触屏点选。保持输入焦点，原生 dialog、combobox/listbox 读屏属性、可见的禁用状态。稳定顶部定位，搜索结果变化不跳动。已使用条目仅在当前运行内排序，不写入设计文件或跨用户保存。

每个指令只代理当前真实 DOM 中存在、可见且启用的原有按钮；绝不旁路实际选择/锁定/历史/安全区逻辑。原按钮所需对象未选择时该命令为「当前不可用」，重新核验当前按钮后才执行。不包含删除、重置项目、提交、下载或外部访问指令。只在当前编辑器工具架可见且没有其他 dialog 或输入控件活动时截获快捷键；实际触屏不需要键盘。不会修改项目、阻止正常表单输入或假装执行不存在的按钮。搜索与打开工具本身不产生项目历史；真正应用现有工具仍由原历史/预检负责。

复现 `node tests/v92-command-palette.mjs` 与 `node tests/v92-command-palette-browser.mjs /path/to/chrome-headless-shell`。真实桌面/390px 触屏结果和截图存 `artifacts/v92-command-palette/`。不承诺全站所有动作均可搜索或第三方应用兼容；保守只注册已有验证的直接控件。

实际验收：16 项搜索模型，20 项 Chromium 真实浏览器检查。桌面 Ctrl+K、关键词命中、空结果、禁用对象不误执行、实际原品牌套件、唛头组件、双面纸材及新的原创矢量插画真实对话框、输入表单不被截获、390px 触屏适合窗口、实际两个唛头对象用指令进入第十轮精确间距并应用为 6mm，单个真实历史记录，再从指令撤销。
