# 第五章系统框架与界面截图

本目录收录图 5-2 至图 5-13。图 5-2 保留可编辑的 [SVG 源图](fig5-2_system_framework.svg)，其余图片由 [截图脚本](../../scripts/capture-chapter5.mjs) 在独立的浏览器会话中生成。六条文献的核对结果见 [文献核对记录](reference_check.md)。

## 图片清单

| 图号 | 文件 | 内容与取景 |
| --- | --- | --- |
| 5-2 | [系统框架](fig5-2_system_framework.png) | 从 SVG 渲染为 3200 × 1800 的 PNG，标明系统入口、两种组学分析路径、结果导出与底层支持。 |
| 5-3 | [系统概述](fig5-3_system_overview.png) | 截取页首、模型卡片和系统特性，到数据集表格之前为止。 |
| 5-4 | [数据集表格](fig5-4_dataset_table.png) | 单独截取表格标题、表头和 8 个 TCGA 队列，含样本、特征、事件、删失和模型支持情况。 |
| 5-5 | [DTAESurv 上传与配置](fig5-5_dtaesurv_main.png) | 显示基因表达文件名、30 个样本 / 96 个特征、BLCA 参考队列和模型配置。 |
| 5-6 | [DTAESurv 结果](fig5-6_dtaesurv_results.png) | 截取任务摘要、四张指标卡、KM 曲线、风险评分分布、前 10 个预后基因和风险分层概况。 |
| 5-7 | [SCRSurv 上传与配置](fig5-7_scrsurv_main.png) | 显示三个文件的独立解析结果、参考队列、网络结构和损失权重设置入口。 |
| 5-8 | [SCRSurv 结果](fig5-8_scrsurv_results.png) | 与图 5-6 采用相同的结果区取景，右下图为多组学贡献度。 |
| 5-9 | [登录页](fig5-9_login.png) | 登录面板在视口内水平、垂直居中，输入框为空。 |
| 5-10 | [用户管理](fig5-10_user_management.png) | 管理员可查看用户、角色和启用状态。 |
| 5-11 | [任务记录](fig5-11_task_history.png) | 当前会话的两次预测任务与本地历史条目，含筛选、检索和操作区。 |
| 5-12 | [预测进度](fig5-12_progress.png) | DTAESurv 处理已上传文件时的特征子空间构建阶段。 |
| 5-13 | [PDF 报告预览](fig5-13_pdf_report.png) | 完整的 SCRSurv 报告和打印工具栏。打印时仅保留报告正文，使用 A4 纵向纸张。 |

## 数据与指标

截图脚本在内存中生成三个矩阵，使用相同的 30 个样本标识。基因表达文件另含 `survival_time` 与 `event` 列。样本标识和随访字段均不计入组学特征。

| 文件 | 组学 | 样本数 | 特征数 |
| --- | --- | ---: | ---: |
| `BLCA_expression.csv` | 基因表达 | 30 | 96 |
| `BLCA_methylation.tsv` | DNA 甲基化 | 30 | 128 |
| `BLCA_CNV.csv` | 拷贝数变异 | 30 | 64 |

DTAESurv 读取基因表达矩阵，SCRSurv 需要三种组学同时上传。两次预测均保留上传文件并选用 BLCA 参考队列。DTAESurv 支持 BLCA、CESC、LGG、LIHC、LUAD、LUSC、SKCM，SCRSurv 支持 BLCA、CESC、LIHC、LUAD、SARC、SKCM。

| 模型 | BLCA C-index | BLCA AUC | 高风险 / 低风险样本数 |
| --- | ---: | ---: | ---: |
| DTAESurv | 0.6748 | 0.7358 | 15 / 15 |
| SCRSurv | 0.685 | 0.734 | 15 / 15 |

**解读范围**　当前接口接收文件元数据。风险评分、随访时间和事件由 `generatePrediction` 按模型、队列和样本数以固定种子生成。图中的 KM 曲线用于说明分层和绘图流程。C-index 与 AUC 取自参考队列配置，不能据此推断上传样本的实测性能。若基因表达文件缺少生存时间或结局字段，指标卡标记为未计算，并省略 KM 曲线。

KM 曲线按风险评分中位数分组，高于中位数为高风险，其余为低风险。两组按随访时间并集绘制阶梯线，各自止于末次随访。指标卡、报告与 CSV 采用同一分组规则。

## 重新生成与验证

在项目根目录使用 Node.js 22.18 及以上版本和 Bun。先安装项目依赖与 Playwright Chromium，然后运行以下命令。

```sh
npm run lint
npm test
npm run build
npm run capture:chapter5
```

- 脚本默认用本地生产构建在 `127.0.0.1:3105` 启动临时服务，结束后关闭。已有服务可通过 `BASE_URL` 指定。登录信息、角色与任务保存在独立浏览器上下文的 localStorage 中。
- 可用 `CHROMIUM_PATH` 指定浏览器可执行文件。Windows 未找到配套 Chromium 时会使用本机 Edge。将 `CHAPTER5_PDF_DIR` 指向临时目录可留存两个模型的打印文件。
- 截图视口为 1920 × 1080，设备像素比为 1。图 5-3、5-4、5-6、5-8 按内容裁剪。脚本还会在 1440 × 900 下重复登录、上传、预测和预览，检查居中、横向溢出、解析计数、图表、基准值、控制台与页面错误。
- 两个模型的预览与打印共用同一报告正文。脚本检查打印时主页面和工具栏已隐藏、正文位置正确且每份报告只占一页。检查全部通过后才替换 12 张 PNG。
