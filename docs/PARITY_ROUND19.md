# 第十九轮：生产工作流、物理笔宽与四格式接收验证

用户目标是不断全面对标和升级真实工具，而非用测试数量宣称超越。优先攻克已识别的物理与业务输出缺口；同时保留免费、本地、无需登录的独立编辑路径。

## 研究与验收依据（编码前）
- 用户项目公开开发规范《BOXSTUDIO_DEVELOPMENT_SPEC_CURRENT》§§11–12、15–16：美线侧封箱正侧唛、SKU/CRN/箱号等关联、条件多箱提醒、组合编码、可验证的批量数据与生产规则。
- [GS1 官方条码质量说明](https://support.gs1.org/support/solutions/articles/43000734141)：图文与实际编码值、扫码空白区等均须关注；电子解码不代表实际印刷等级。
- [Microsoft Excel 前导零说明](https://support.microsoft.com/en-us/excel/keeping-leading-zeros-and-large-numbers)：数字显示格式与真实文本不同；不能猜测已经丢失的识别号。
- [Adobe Illustrator 生产预览](https://helpx.adobe.com/illustrator/desktop/get-started/learn-the-basics/artwork-preview-modes-in-illustrator.html)、[分色预览](https://helpx.adobe.com/illustrator/desktop/manage-colors/learn-color-basics/preview-color-separations.html)：核验实际文件是独立步骤，不等同工厂验收。
- [Pacdora 公开刀版生成器](https://www.pacdora.com/tools/dieline-generator)：真实参数化尺寸、纸厚、材质和原生刀版下载；不把不可见的账户内功能当实测。
- 真实专业编辑器的数值输入、变换关联与笔宽应清晰、可发现，优先保证实际移动端、历史操作、持久化和输出一致。参见本轮各技术说明。独立原创开发，不抓取或复制未授权商业图稿/代码。

## 本轮切片
1. 独立唛头新增显式生产主模板与实际双面业务门槛。正侧唛、原生 PDF/SVG、实际解码、业务失败原因、批量导入与还原须验证；历史常规模板不自动套用新客户门槛。
2. 原生无填充矩形显式版本化实体毫米描边；新建或明确转换后保持物理笔宽跨角度一致，未迁移历史文件的旧输出字节保留。真实编辑器数值、触屏、比例关联、预览和实际保守描边范围一起验证；不扩张未经验证类型。
3. 纸盒原有四格式包追加最小原生几何见证，核验生成 PDF/AI、DXF 的实际字节及几何结构；旧v1只基本/摘要校验。JPG仍电子尺寸核对稿，软件不声称进行物理制造、验证色彩等级或厂检。保留现有真实交叉刀线阻断。
4. 新版源码、Windows本地预览和完整实际输出验收，用户私人资源独立、本机保留。全量真实工作流的迭代不代表已全面超越所有同行。
