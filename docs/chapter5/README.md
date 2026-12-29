# 第五章展示材料（V2）

本目录保存第五章系统展示截图和截图自动化脚本对应的输出文件。截图使用 1920×1080 浏览器视口、deviceScaleFactor=1，登录后以 BLCA 示例队列完成预测，页面文字和图表保持可读。

## 截图清单

| 文件 | 内容 |
| --- | --- |
| `fig5-3_system_overview.png` | 登录后的系统概述页，含横幅与算法卡片 |
| `fig5-4_dataset_table.png` | 支持数据集表格，含 8 个 TCGA 队列、样本数、特征数、事件/删失统计和支持模型 |
| `fig5-5_dtaesurv_main.png` | DTAESurv 自定义文件上传，显示解析成功、参数配置和开始预测按钮 |
| `fig5-6_dtaesurv_results.png` | DTAESurv 结果总览，含指标卡、KM 曲线、风险分布和 Top 预后基因 |
| `fig5-7_scrsurv_main.png` | SCRSurv 三组学文件解析状态与参数分组 |
| `fig5-8_scrsurv_results.png` | SCRSurv 结果总览，含三类图表和多组学贡献度量化分析 |
| `fig5-9_login.png` | 登录页（如需重新生成，可在脚本中增加登录页截图） |
| `fig5-10_user_management.png` | 管理员视角的用户管理页 |
| `fig5-11_task_history.png` | 任务记录页，包含自动注入的历史记录与筛选/操作 |
| `fig5-12_progress.png` | 预测进行中的分阶段进度条 |
| `fig5-13_pdf_report.png` | A4 PDF 报告预览页 |

## 重新生成

在项目根目录先启动开发服务，再运行：

```bash
bun run dev
bun run capture:chapter5
```

脚本 `scripts/capture-chapter5.mjs` 会在临时目录生成 CSV/TSV 输入文件，执行登录、示例数据集预测、任务记录和报告预览截图，完成后自动清理临时输入文件。

## 展示口径

- DTAESurv 支持 BLCA、CESC、LGG、LIHC、LUAD、LUSC、SKCM 七个队列。
- SCRSurv 支持 BLCA、CESC、LIHC、LUAD、SARC、SKCM 六个队列。
- SCRSurv 自定义预测必须同时上传基因表达、DNA 甲基化和 CNV，选择示例数据集时由系统自动提供完整三组学输入。
- 登录采用 localStorage 演示级权限。管理员可进入用户管理，普通研究人员不显示该导航项。
- 自定义文件未检测到生存时间/状态时仅展示风险评分与风险分层，不显示编造的 C-index/AUC。
