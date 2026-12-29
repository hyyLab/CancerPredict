# 第五章系统框架与界面截图

图 5.2 至图 5.13 的文件名对应论文图号。修改框架时编辑 [SVG 源图](fig5-2_system_framework.svg)，再运行 [截图脚本](../../scripts/capture-chapter5.mjs) 渲染框架并截取 11 张界面图。论文中的双语题注独立排版，不写入 PNG。文献核对结果见 [文献核对记录](reference_check.md)。

## 图片清单

| 图号 | 中文题注标题与 PNG | 英文题注标题 | 取景范围 |
| --- | --- | --- | --- |
| 5.2 | [系统总体框架图](fig5-2_system_framework.png) | Overall System Framework Diagram | 白底，3200 × 1800 像素。展示登录与权限、各功能入口、数据上传与预处理、预测模块、结果可视化与导出及数据层。 |
| 5.3 | [系统登录界面](fig5-3_login.png) | Login Interface of the System | 只截登录卡片，输入框保持空白。 |
| 5.4 | [用户管理界面](fig5-4_user_management.png) | User Management Interface | 仅截取用户管理面板，展开新增用户工具栏，保留完整用户表和操作列。脚本未保存新用户。 |
| 5.5 | [系统概述界面](fig5-5_system_overview.png) | System Overview Interface | 从标签导航至系统特性，包含两种模型的简介。 |
| 5.6 | [TCGA数据集信息表格](fig5-6_dataset_table.png) | Information Table of TCGA Datasets | 保留表格上方的标题、说明、表头和全部 8 个队列。 |
| 5.7 | [DTAESurv模块主界面](fig5-7_dtaesurv_main.png) | Main Interface of the DTAESurv Module | 保留顶部导航、基因表达矩阵解析结果、BLCA 参考队列和模型配置。 |
| 5.8 | [SCRSurv模块主界面](fig5-8_scrsurv_main.png) | Main Interface of the SCRSurv Module | 保留顶部导航、三个文件的解析结果、参考队列、网络结构和损失权重设置入口。 |
| 5.9 | [预测进度界面](fig5-9_progress.png) | Prediction Progress Interface | 截取 DTAESurv 处于特征子空间构建阶段的进度卡片。 |
| 5.10 | [DTAESurv预测结果界面](fig5-10_dtaesurv_results.png) | Prediction Result Interface of DTAESurv | 任务摘要、指标卡、KM 曲线、风险评分分布、前 10 个预后基因和风险分层概况。 |
| 5.11 | [SCRSurv预测结果界面](fig5-11_scrsurv_results.png) | Prediction Result Interface of SCRSurv | 取景与图 5.10 一致，右下图为多组学贡献度。 |
| 5.12 | [PDF报告预览界面](fig5-12_pdf_report.png) | PDF Report Preview Interface | 完整的 SCRSurv 报告预览窗口，含打印工具栏。 |
| 5.13 | [任务记录界面](fig5-13_task_history.png) | Task History Interface | 模型筛选、检索工具栏及任务表，包含本次运行的两次预测和本地历史条目。 |

图 5.2 中，预测模块依次执行校验解析、预处理与 Z-score 标准化、特征构建、模型加载推理、风险评分与分层、结果汇总。图中的模型加载推理和 MySQL / Prisma 数据层描述系统设计。当前截图流程使用浏览器的 `localStorage` 保存用户与任务，[Prisma 配置](../../prisma/schema.prisma) 指向 SQLite，复现截图无需连接 MySQL 或加载模型权重。

## 数据与指标

脚本在内存中生成三个矩阵，使用相同的 30 个样本标识。基因表达文件另含 `survival_time` 与 `event` 列。样本标识和随访字段均不计入组学特征。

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

**解读范围**　当前预测接口接收文件元数据。[generatePrediction](../../src/lib/survival-analysis.ts) 根据模型、队列和样本数确定随机种子，生成合成风险评分、随访时间和事件。KM 曲线用于说明分层和绘图流程。C-index 与 AUC 取自参考队列配置，不能据此推断上传样本的实测性能。若基因表达文件缺少生存时间或结局字段，界面省略 KM 曲线，指标卡中的 C-index 和 AUC 显示为“—”。

风险评分高于中位数的样本归入高风险组，其余归入低风险组。两组 KM 曲线按随访时间并集绘制阶梯线，各自止于末次随访。指标卡、报告与 CSV 采用同一分组规则。

## 重新生成与验证

在项目根目录使用 Node.js 22.18 及以上版本和 Bun。安装项目依赖与 Playwright Chromium 后运行以下命令。

```sh
npm run lint
npm test
npm run build
npm run capture:chapter5
```

- 默认使用本地生产构建在 `127.0.0.1:3105` 启动临时服务，结束后关闭。可通过 `BASE_URL` 指定已有服务。每次验证均使用独立浏览器上下文。
- 可用 `CHROMIUM_PATH` 指定浏览器可执行文件。Windows 未找到配套 Chromium 时会使用本机 Edge。将 `CHAPTER5_PDF_DIR` 指向临时目录可留存两个模型的打印文件。
- 界面截图按面板内容调整视口宽度，以 2 倍像素密度截取组件边界，去除空白页边和页脚。脚本还会在 1440 × 900 视口复查居中、横向溢出、文件解析计数、图表与指标，并检查控制台、页面和网络错误。
- 两个模型的结果区、报告预览和打印版均检查红色高风险曲线与绿色低风险曲线。在高风险曲线横向中点，同一时刻两线的纵向间距须超过两条曲线中较大垂直跨度的 25%。这项检查只验证画面分离度。
- 打印时隐藏主页面和工具栏，每份报告只保留一页 A4 纵向正文。脚本先将 PNG 写入临时目录，全部检查通过后才更新本目录的 12 张图。
