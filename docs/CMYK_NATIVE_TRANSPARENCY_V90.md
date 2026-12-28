# V90 原生 CMYK ICC 透明组（明确选择）

## 入口与默认值

盒型编辑器 → 生产工作台 → 下载 → 拼版生产 → 印刷图文与刀线配准 → 本机印厂 CMYK ICC → 勾选「原生 CMYK 透明混合（所选 ICC）」→ CMYK PDF 与转换报告 JSON。单盒生产交接包使用同一原生 PDF 引擎，独立于刀线和真实 RGB SVG。选项默认关闭，保持之前的仅不透明 CMYK 策略；不改变项目色值、图元、图片、撤销记录或项目文件，不上传/持久保存 ICC。更改选项失效旧报告，且从不静默切换 RGB 或展平。R8 技术编码单 K 仍可选择，二者共同开启也完成实际分色与电子扫码测试。

## 文件内部与印刷边界

- 每个普通图文色值、原尺寸图片像素、已核验渐变都先以既有 LittleCMS WASM 实际转换到用户明确选择的 CMYK 输出类 ICC。本次不改变 V88 色彩引擎、ICC 标签/意图/BPC 验证及渐变 16-bit 采样误差检测。目标为同一 ICC，而非用 RGB 数值冒充 CMYK。
- PDF 1.7 原生透明组使用四通道 **ICCBased** 色空间（解压 stream 的 SHA-256 即所选 ICC），`/Group << /S /Transparency /CS [/ICCBased …] /I true /K false >>` 明确指定给 Page 和每个独立注册源 Form。每个真实拼版位置仍由同一个源 Form 使用严格矩阵，不生成整页栅格或隐式白底。使用 **Normal** 混合；目标 CMYK 通道先转换再合成，结果可能与 RGB 屏幕合成不同，不承诺 RGB 外观等色。
- 原生对象透明度使用明确 alpha 常量 `/ca /CA`，需要整体应用 opacity 的对象或合法 SVG 分组用隔离组，先在组内合成再单次应用组透明度。填色与描边按 SVG 绘制顺序进行。物理窗口剪裁仍是实际 `W* n` 奇偶路径（非白色模拟）。独立渲染前核对真实窗口 metadata/clipPath、注册对象引用和关键内容安全距离，实际剪裁计数须与注册对象匹配。
- 精确解码的原始 8-bit PNG，颜色和 alpha 独立；颜色实际转换为原像素大小四通道 CMYK Image XObject，独立原尺寸 8-bit 灰度 `/SMask`，不预乘、不加 /Matte、不重新采样，不使用白底替代。拒绝浏览器回读解码的透明 WebP、带额外色彩配置或未能精确解析的 PNG 等未经验证的路径（RGB 仍依其原规则提供）。
- 实际透明渐变采用已核验的逐段 16-bit 目标色值采样、变化 alpha 的独立原生灰度 shading + luminosity soft mask；非简单端点换色。在同一 ICC CMYK 空间合成。纯白矢量 mask 仍是局部几何剪裁；未知 mask/滤镜、非 Normal 混合、无法可靠渲染的非原生元素、复杂渐变描边、局部工艺模拟明确阻断。不可用作真实白墨、专色或透明材质油墨工艺模拟。
- CIE-based CMYK group 内的直接 DeviceCMYK 技术码由 `/DefaultCMYK` 明确映射到同一 ICC profile，保持 R8 直接 `0 0 0 1 k/K` 及留白 `0 0 0 0 k`、显式 `OP=false op=false OPM=0`。RIP 须使用相同目标输出条件/保数分色，不能任意执行二次色彩转换或叠印覆盖。测试 profile 是 CC0 合成测试 LUT，**不是印厂实物 profile**。须核对实际纸材、印刷油墨、墨量、物理反差/码等级及一贯生产 RIP 对原生透明度的支持。
- 无 OutputIntent、非 PDF/X、无实际纸样/色差/实物条码质量认证。在选定 ICC 的 CMYK 通道中进行原生 Normal alpha 合成，电子显示设备差异、RIP 重定向、插值、印刷网点和承印材料均会改变外观。报告中的最高观察墨量仅为实际颜色/像素及渐变采样统计，不是印厂墨量上限或完整页面混合后的逐像素 TAC 测量。

### API 与报告

`artworkPdfFromSvgV88(result,{profileBytes,profileName,renderingIntent,blackPointCompensation,nativeCmykTransparency:true,technicalCodesKOnly:true})`，两个选项都必须为明确布尔值，缺省为 false。沿用 `buildSingleArtworkPdfV88` / `buildImposedArtworkPdfV88`，不重算配准。报告的 `cmykTransparencyPolicy` 实际包含 `enabled,used,mode,blendSpace,profileSha256,sourceIsolated,pageIsolated,normalBlendOnly,groupKnockout,flattened,defaultCmykRemappedToProfile,constantAlphaPaints,softMaskImages,softMaskGradients,isolatedObjectGroups,transparentImagePlacements,limitations`。image/gradient softMask 数按唯一 PDF 资源；alpha paint 和隔离对象组是实际源绘制次数（若源内容有真实独立的出血及内区副本，则依源区绘制次数计），不乘以拼版次数。区域剪裁由实际 V90 source report 配准检查负责。

## 可独立复验

```sh
node tests/v90-cmyk-alpha.mjs
node tests/v90-cmyk-alpha-browser.mjs /path/to/chrome-headless-shell
python tests/v90-cmyk-alpha-verify.py
node tests/v90-cmyk-alpha-scan.mjs
```

依赖项目原 npm 依赖（zxing-wasm），Chrome/headless，Python Pillow/pypdf、系统 liblcms2、Ghostscript。使用 CC0 合成 ICC（仅测试）。模型真实单张、4 联 90°、整体 group opacity 和单对象 fill/stroke opacity，再加实际浏览器 4 联 PDF。独立解析真实 Page/Form Group、嵌入 ICC 字节 SHA、DefaultCMYK、alpha 常量、灰度软遮罩、实际 PNG 四通道颜色/各 alpha 原值、真实版位。Ghostscript tiffsep 254dpi 过程四版逐位置与**独立** system LittleCMS 的目标通道 Normal 合成参考值比较。实际 K 版裁图再由 ZXing 电子解码，而非从原始编码重新绘制。实际另渲染 RGBA PNG 核对零 alpha 仍露空白、半透明仍 128/255、完全不透明为 255/255；此 PNG 属独立查看参考而非生产图文。测试不可替代印厂实际验收。

## 技术依据（公开原始规范/API 文档）

- Adobe PDF Reference 1.5，§4.5（默认设备空间及匹配 ICC 的隐式设备转换），§7.2.3（透明混合空间），§7.5.5（Transparency Group XObjects），§7.6.1（CIE-based 透明组与默认色空间映射）：https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/pdfreference1.5_v6.pdf#page=501 。把目标双向 CMYK ICC 明确用作透明组混合空间，而不是仅写入 profile 名或让查看器自由选择 RGB/CMYK。
- PDF Association 发布的 ISO 32000-2:2020 第 11 章正式勘误，透明度与默认设备空间映射：https://pdf-issues.pdfa.org/32000-2-2020/clause11.html 。此处作为原生透明语义的交叉核对，并非宣称输出 PDF 2.0。
- Ghostscript 官方色彩管理文档（透明混合、目标配置及颜色转换）：https://ghostscript.readthedocs.io/en/gs10.06.0/GhostscriptColorManagement.html 。测试显式将 DefaultCMYKProfile 及 OutputICCProfile 都设为同一个已知 fixture，避免错误测试条件中的重新分色。
