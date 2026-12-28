# V93 · 可编辑品牌文字样式 / 批量格式复用

V92 的文字预设保存一个文字对象（包含文案）。V93 的**文字样式只保存格式属性**，适合相同品牌的 SKU、配方、规格、说明及多面纸盒；不保存原文、变量、坐标、文字框尺寸、图层 ID，也不引入自动联动关系。复制到目标后，属性是原本可编辑的文字格式，即使删除本机样式，已应用对象的外观仍保留。

## 字符范围抽取

选择任意原生字体文字对象 → 文字排版 → 选择文字内容框中的字符 → 展开 **字符样式库 · 抽取 / 复用** → 命名后保存。字符样式分组：

- 字体、真实字重、斜体；
- 字号（毫米）；
- 文字颜色；
- 下划线、删除线；
- 字距（千分之一 em）、基线偏移、上下标。

混合选区中不同值的属性组明确排除，并提示哪些组未采样，避免错误地用首字覆盖整个选区。选中目标字符、挑选已保存样式、勾选需要的组、应用。使用 R11 的字素及变量原子范围规则；例如选中 `{{sku}}` 内一部分会完整应用到该标记对应的展开值，不改原始标记或变量值。应用前以实际字体轮廓预检；缺字/溢出阻断。再点击文字排版的“应用”提交；关闭窗口保持原对象。上下标等字符位置仅可应用在明确选中的字符范围，不提供不安全的整段自动应用。

## 对象基础样式 / 段落样式的整批应用

选择文字对象 → **品牌文字样式 · 格式批量复用**。可从任意当前文字框读取基础字符格式或段落格式。段落字段组：对齐/框内位置、横竖排、行距/毫米字距/硬换行段间距、自动折行。支持选择部分组保存，或应用时只选择需要的组。

- “仅基础样式”不修改既有混合字符片段（若全部字符都有显式片段，基础颜色可能不会产生视觉差异）；“统一选中属性”只修改显式选择的属性组，保留原片段长度、内容及其余值。
- 逐项选择当前工作区 1–40 个文字对象。锁定目标不可选。预检全部目标，显示最多前4个真实字体轮廓前后对照及完整检查列表。禁止自动改大小、位置、变量或文案；任一目标缺字、溢出或失效即阻断整个批次。预检后若项目、运输变量或目标对象变化，必须重新预检。仅对通过预检的整个批次一次提交。
- 本机样式最多60个。导出/导入专用 `boxstudio.type-styles.v93` JSON，不含项目文字；导入验证属性组、字体及真实字重、数值范围、名称和ID，重名/同ID内容冲突不覆盖，验证失败不改变已有库。独立备份不与 V84 素材包混淆。无登录、无网络字体新增。
- 快照复制而非 Figma/Illustrator 的自动同步链接样式；段落样式范围为整个现有文字框，非一个框内部各自独立的段落样式对象。真实原生字体/源范围/输出路径沿用既有 R11 HarfBuzz、SVG/PDF 和3D图集。仅电子校样；不宣称 PDF/X、实际印厂颜色或印刷实物验证。

## 验收

```sh
node tests/v93-type-styles.mjs
node tests/v93-type-styles-browser.mjs /path/to/chrome-headless-shell
python tests/v93-type-styles-verify.py
```

证据 `artifacts/v93-type-styles`。模型覆盖真实混合组、一致的变量原子、局部字符保留、段落独立、基础/统一、原子批次、锁定/溢出/陈旧拒绝、内容无关备份及原生出图。独立验证通过 Poppler/Inkscape 254 dpi 比较图文 PDF、SVG，pypdf 检查原生 Bézier 轮廓和无图片替代文字。浏览器实际执行唛头文字抽取、字符范围应用、批次检查、样式下载/重载、纸盒复用、印刷图文及移动端。

## 调研

- Adobe Illustrator [Create and edit character and paragraph styles](https://helpx.adobe.com/illustrator/desktop/design-with-text/edit-format-text/create-and-edit-character-and-paragraph-styles.html) – 将可复用格式与内容解耦。
- Adobe Illustrator [Copy appearance attributes between objects](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/apply-graphic-styles/copy-appearance-attributes-between-objects.html) – 区分字符格式、段落格式并可选择复制属性。
- Figma [Create and apply text styles](https://help.figma.com/hc/en-us/articles/360039957034-Create-and-apply-text-styles) – 从已有格式建立样式，并经样式选择器复用。
- Figma [Explore text properties](https://help.figma.com/hc/en-us/articles/360039956634-Explore-text-properties) – 行距、字距、换行等应明确展示。

以上仅参考独立属性、复用和样式检查工作流，未复制他方专有视觉素材、实现或商业模板。
