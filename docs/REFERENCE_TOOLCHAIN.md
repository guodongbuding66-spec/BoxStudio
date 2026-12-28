# 对标研究与本地验收工具（隔离安装，不是产品依赖）

本轮根据用户指定的 GitHub 收藏参考，验证官方包发布者及仓库，在独立工具目录中安装下列工具。它们用于研发和验证，不给 BoxStudio 用户增加下载、登录或付费要求。

| 工具 | 版本或来源 | 实际验证 |
|---|---|---|
| REA / rea-agents | 7.2.0，https://github.com/morluto/rea | 对自有 BoxStudio `src/layoutV83.js` 与 `src/v67Ui.js` 做 structure-only 静态分析，成功生成可核验 Evidence。 |
| Playwright MCP | @playwright/mcp 0.0.88，https://github.com/microsoft/playwright-mcp | 本地隔离 Chromium，初始化、工具发现、真实访问产品和采集 UI 结构。 |
| Chrome DevTools MCP | 1.17.0，https://github.com/ChromeDevTools/chrome-devtools-mcp | 真实本地页面导航、快照与控制台检查，无当次 console 消息。 |
| Design-first UI Prompting | https://github.com/MengTo/Skills/tree/main/agent-skills/ui/design-first-ui-prompting | 统一布局、类型、颜色约束和设计方向，按工作流验收而非换栈。 |
| Impeccable | https://github.com/pbakaus/impeccable/tree/main/plugin/skills/impeccable | 阅读 Operate / craft-floor 设计规则，对实际渲染的交互界面检查克制色彩、布局、焦点及状态。 |
| Modern Web Guidance | https://github.com/GoogleChrome/modern-web-guidance/tree/main/skills/modern-web-guidance | 阅读布局与无障碍指南；实现 CSS Grid、Flexbox、可键盘调节分隔条和窄屏检查。 |
| get-web-design | https://github.com/liaocaoxuezhe/get-web-design，abc816f54338b7abe531982ccceb6e56c0a56686 | Chrome DevTools MCP 在 BoxStudio 本地页面取得实际 DOM 和 computed CSS，生成结构化 DESIGN.md。 |
| clone-website 模板/Skill | https://github.com/JCodesMore/ai-website-cloner-template，d0aa509f43e6f73a06ec391f88f8ab4c2a8aa79c | 独立参考副本，采用观察→路线映射→实现→同视口实测的工作法；不引入其 Next.js 脚手架或复制商用资产。 |

复用时在单独目录安装已验证固定版本：

```sh
mkdir boxstudio-research-tools
cd boxstudio-research-tools
npm init -y
npm install --ignore-scripts --save-exact rea-agents@7.2.0 @playwright/mcp@0.0.88 chrome-devtools-mcp@1.17.0
```

这些工具使用本地 CLI 或隔离 stdio MCP 进程，不修改 Dot/Work/Codex 平台的全局配置，也不声明已在用户 Windows 电脑全局安装。只对自有或明确授权分析的源码/构建使用 REA；外站研究观察合法公开页面和可见控件，不绕过注册、登录或付费，不能将第三方专有实现/商用素材直接搬入工程。安装前核对仓库与许可；不执行未经审查的 curl | bash 或账号连接安装器。
