# V92 · 可编辑精密混合排版

## 实际入口

唛头或纸盒设计编辑器 → **文字预设** → 类别 **精密排版 · V92**。10款原创的容量、配方、尺寸、指数、变量批次、编号、编辑签、储存说明、纸材定量、竖排题签均为可编辑的真实字形组合，不是图片，也不代表经验证的产品规格或合规文案。原48款保留，总计58款。卡片及放大详情使用真实字体轮廓预览，支持选择目标面/尺寸、收藏和插入。

选择文字对象 → **文字排版** → 在内容输入框选择字符范围。混合样式区可分别设置：

- **片段字距**：-500–1000，每单位为有效字号的千分之一；空值/继承跟随全局毫米字间距。字距沿实际字符簇/排版方向计算，不逐UTF-16代码单元加空白，不为末尾添加字距。
- **基线偏移**：-1000–1000，每单位为该片段原始字号千分之一；零恢复。横排正值向上；竖排沿横向基线调整。
- **常规 / 上标 / 下标**：保留原文字、原字号及字体。上下标几何缩放为66%，分别按原字号上移35%、下移22%；可叠加手动基线偏移。它是明确的几何排版处理，不宣称使用每个字体原生的 OpenType `sups/subs` 替代字形。
- **额外段间距**：0–300% 基准字号，仅硬换行之后增加，自动折行不重复增加。行距仍独立控制。

范围选择扩展至完整字素及变量标记；只改变被应用的字段，避免覆盖其他混合样式。HarfBuzz/bidi 原有字体缓存用于字符簇排版及复杂文字；字体字重、实际轮廓和装饰均随布局。旧项目没有新增可选字段时保持旧布局路径；原字号不因上下标操作丢失。个人样式保存、实际尺寸缩放、便携备份、唛头块、纸盒套件均保留受验证的字段。

## 实际出图

预览、原生SVG、PDF及3D面图集共享实际字体轮廓，通过原有注册/导出流程；不以截图冒充印刷向量。空白字符保留字宽但不会生成非法空路径；已用等尺寸的独立 PDF/SVG 光栅对比验证。精密排版不保证字体包含所有 Unicode 字形，缺字仍由字体预检报告；不宣称印厂色彩、设备套准、PDF/X、光学字距或所有字体的原生上下标设计。本轮没有引入第三方商业模板、品牌、字体或网络依赖，使用仓库已有字体及其许可。

## 可复验

运行如下命令（需仓库现有 Node/HarfBuzz、Chrome Headless Shell，独立验证另需 Inkscape、Poppler、Python Pillow、numpy、pypdf）：

```sh
node tests/v92-precision-typography.mjs
node tests/v92-precision-typography-browser.mjs /path/to/chrome-headless-shell
python tests/v92-precision-typography-verify.py
```

实际证据目录：`artifacts/v92-precision-typography/`。模型含原生轮廓、相对字距/基线、真实上/下标高度与位置、硬换行/自动换行区别、复杂文字、字素/变量范围、部分样式更新、可移植样式及实际原生 PDF/3D 面图集。浏览器从唛头界面插入、编辑、保存、重载及复用到纸盒，下载实际文件，并以390px验证操作界面。独立脚本检查 PDF 没有文本显示运算符或图片替代字体，并逐像素比较实际 PDF/SVG；仅代表电子参考。

## 公开专业交互参考

- Adobe Illustrator: [Adjust line and character spacing](https://helpx.adobe.com/illustrator/desktop/design-with-text/edit-format-text/adjust-line-and-character-spacing.html), [Character and paragraph styles](https://helpx.adobe.com/illustrator/using/character-paragraph-styles.html), [OpenType text features](https://helpx.adobe.com/illustrator/desktop/design-with-text/special-characters-glyphs/format-text-with-opentype-features.html), [Paragraph spacing](https://helpx.adobe.com/uk/illustrator/desktop/design-with-text/edit-format-text/adjust-paragraph-spacing.html).
- Figma: [Create and apply text styles](https://help.figma.com/hc/en-us/articles/360039957034-Create-and-apply-text-styles), [Explore text properties](https://help.figma.com/hc/en-us/articles/360039956634-Explore-text-properties).

参考其独立字符/段落控制和可复用、可编辑的工作流，非复制界面、视觉资产或商业模板。
