# V88 独立 ICCBased CMYK 印刷图文 PDF

## 实际使用入口

在 **生产交接与核验** 选择独立图文 PDF → **ICCBased CMYK**，加载自己的印刷输出 ICC/ICM 文件、选择渲染意图及黑点补偿；通过图文/结构预检和确认后下载交接候选 ZIP。独立 CMYK PDF、RGB 原图文 SVG、独立结构刀线、配准核对 SVG、报告、SHA-256 清单均分开。图文 PDF 的 profile 字节随明确选择的 PDF 嵌入，不上传、不存入原可编辑项目。

在 **纸张拼版与用纸计算 → 印刷图文与刀线配准** 使用 **印刷 ICC 转换** 工作区：上传 ICC，选择相对色度 / 感知 / 饱和度 / 绝对色度及黑点补偿，先核对实际版位及预警；下载 **印刷图文 PDF · CMYK** 和独立 **转换报告 JSON**。使用当前已验证的同一版位/矩阵，不是另算一张印刷稿。移除 ICC、零可放置、源稿/警告/设置变化或实际转换失败会阻断 CMYK 下载和旧报告。RGB PDF 和 SVG 仍按各自原路径提供。

没有随应用内置默认印厂 profile；屏幕校样仍是实际 RGB 源图文的屏幕预览，不是经过校准的印厂或显示器软打样。用户必须提供目标纸材、墨水及印厂确认的 CMYK 输出 profile。

## 真实转换与输出约束

- 采用 LittleCMS **2.16** WebAssembly，封装发行版 lcms-wasm@1.0.5（MIT）。固定静态 vendor/lcms-wasm-1.0.5/，完整源与 npm integrity、SHA-256、wrapper/core MIT 许可见 [SOURCES.txt](../vendor/lcms-wasm-1.0.5/SOURCES.txt)。只获取并检查原发行文件，未执行第三方安装或构建脚本、未使用外部颜色转换服务。
- 本机严格校验 ICC header、v2/v4、设备类别 prtr、4 通道 CMYK、PCS Lab/XYZ、标签范围/别名、LUT 输入输出维数/存储边界、请求意图对应 B2A 表及反向 A2B0 等。8 MiB 以内；SHA-256 记录精确源 profile 字节。LittleCMS 再验证真实 sRGB→CMYK 8/16 位及反向变换是否能建立，并验证非退化颜色样本。
- 支持 perceptual(0)/relative(1)/saturation(2)/absolute(3)；相对/绝对采用存在的 B2A1，感知 B2A0，饱和 B2A2。不用缺少所请求 LUT 的 profile 隐式回退别的意图。使用 cmsFLAGS_NOOPTIMIZE 和用户选定 cmsFLAGS_BLACKPOINTCOMPENSATION；绝对色度不接受黑点补偿。报告记录版本、标志和实际验证样本。
- 所有不透明原生图元颜色由 LCMS 真实 sRGB 16 位输入转到目标 CMYK 16 位数值。原生轮廓、尺寸、剪裁、字形、复合路径和矩阵仍使用经过注册核对的 V87 矢量管线。PDF 的绘制命令使用 ICCBased 4 通道颜色空间；在 PDF stream 嵌入所选**实际 ICC 字节**，不以简单 RGB-CMYK 公式或把 RGB 坐标改名冒充 ICC。
- 不透明图片在原始存储像素尺寸解码至 sRGB，再逐像素使用 LittleCMS 8 位 CMYK 输出，图像 XObject 使用相同 ICCBased，保持原有尺寸与版位、未重新采样。JPEG 也需要真实解码与转换，不会把 RGB JPEG 原始 DCT 嵌入 CMYK PDF。PDF RGBA 或 JPEG companion 的白背景不会被拿来替代真实图像。
- 不透明线性/径向 RGB 渐变按真实 RGB 插值，通过 LCMS 自适应采样为 PDF FunctionType 0 四通道 16-bit 曲线。每段起始 1025 点，可逐次增加至 8193 点；对相邻采样的全部中点实际转换再核对，最大逐通道误差阈值 0.25% 墨量。重复色标保留分段；未达到校验标准阻断。有限采样校验不是数学上证明任意位置全局最优，更不是只转换端点的线性 CMYK 伪造。
- SVG 的已验证纯白矢量遮罩/路径剪裁只化为几何裁切；透明度低于 1、透明图像像素、渐变透明色标、未验证的透明组混合空间或复杂不支持的图文明确阻断 CMYK。RGB PDF 可继续输出透明源稿，无自动合成白底或静默回退 RGB。
- 印刷 PDF 无隐式白色纸面、无刀线或其他覆盖；用户真实白色对象、条码白底按 ICC 转换。条码黑可能是 ICC 多色黑，不偷换成单黑；印厂需核对实际套准和扫码。观察总墨量最大值来自已转换图元、原尺寸图像和渐变采样，非纸材墨量上限、整页叠印或设备实测结论。
- **PDF 1.7 / ICCBased CMYK，不是 PDF/X、无 OutputIntent、无生产签名/墨量认证或实物校准声明。** 局部工艺/刀版独立交付，不把工艺 RGB 模拟值加到普通印墨。出血仅保留已有绘制延伸，不自动补色。

## 稳定 API

```js
import { artworkPdfFromSvgV88 } from './src/artworkPdfV88.js';
const result = await artworkPdfFromSvgV88(verifiedV86Result, {
  profileBytes: new Uint8Array(fileArrayBuffer),
  profileName: 'user-selected-output.icc',
  renderingIntent: 'relative', // perceptual | relative | saturation | absolute
  blackPointCompensation: false,
});
```

返回实际 Uint8Array PDF bytes 和可序列化 report（colorMode:'cmyk', colorSpace:'CMYK', iccBased:true, profileSha256, profileName, 实际 LUT/渲染意图/黑点补偿、colorConversionStats、pdfX:false, outputIntent:false）。buildSingleArtworkPdfV88 与 buildImposedArtworkPdfV88 从状态/真实配准路径直接序列化；拼版不支持未经验证工艺版分离。旧 RGB artworkPdfFromSvgV87 始终明确 RGB，保持原行为。CMYK 不通过时抛出实际阻断错误（ARTWORK_CMYK_BLOCKED 或已有严格 PDF 预检 ARTWORK_PDF_BLOCKED），不会自动输出别的文件冒充 CMYK。

## 可复验测试

```sh
node tests/v88-artwork-cmyk.mjs
node tests/v88-artwork-cmyk-browser.mjs /path/to/chromium
python tests/v88-artwork-cmyk-verify.py
```

依赖既有 Node/Chromium；独立验证用 Python pypdf、Pillow/ImageCms、系统 native liblcms2、Ghostscript tiff32nc。模型验证固定 ICC 的四个意图/BPC、声明和标签错误阻断、真实路径、四通道原像素 PNG、三段原生采样渐变、单张与90°拼版、透明阻断且原 RGB 保持可用。实际浏览器验证用户入口的本机 ICC 文件/错误文件、警告和版位确认、真实 CMYK 和 RGB 下载、原尺寸 JPEG 真实 CMYK 4 通道、渐变、报告、移动端、ICC 移除和项目状态。

独立脚本读取实际 PDF 的 ICC stream 解压并复算 SHA-256；验证四通道 ICCBased 资源、每个真实填色/图像像素、每段 sampled gradient、每张版位矩阵；native LittleCMS 再按真实 profile/意图/标志得到独立参考，Ghostscript 同一ICC输出物理254dpi CMYK 四通道 TIFF 并逐版位核对实际印色。参考 PNG 将同一 ICC 数据经独立 ImageCms 转换到 sRGB 仅供测试可视化，非印厂/监视器认证。

固定可合法分发的原创 **synthetic test-only** profile tests/fixtures/cmyk-v88-synthetic-test.icc（CC0；源脚本与许可同目录），SHA-256 526b2cb67b6650a1b05770c32963ae06bdcf019f6d867f08c1ea29e2d01bcbe0。它是专为验收生成的非物理合成 LUT，**不是校准印厂 profile，不提供给实际输出作为缺省替代**。实际导出始终使用 LittleCMS 读取所选 ICC。另在有 /usr/share/color/icc/ghostscript/default_cmyk.icc 的本机，对真实 OS profile 独立做 LCMS/Ghostscript 验证，报告记录 hash 与数值；该外部 profile 和含其字节的临时 PDF 不进入交付证据。

证据：artifacts/v88-artwork-cmyk/ 下单张/旋转拼版真实 PDF、原 SVG、实际 ICC 转换报告、实际独立四色验证、合成 profile 参考预览及浏览器截图。前一轮 RGB PDF/PNG 透明度和独立原生剪裁专项仍可运行。
