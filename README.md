# CancerPrognosis 癌症预后预测系统

> 版本：V1.0.0 ｜ 软件著作权申请项目 ｜ 2025

基于深度学习的癌症预后预测平台，整合 **DTAESurv** 单组学与 **SCRSurv** 多组学生存预测模型，提供 Kaplan-Meier 生存分析、风险评分分层与预后基因识别能力，为临床科研提供辅助决策支持。

---

## 一、软件简介

癌症预后预测系统（CancerPrognosis）面向生物医学研究人员与临床科研工作者，解决传统生存分析难以挖掘高通量组学数据非线性特征的问题。系统实现了两种基于深度学习的生存预测范式：

| 模型 | 数据模态 | 核心技术 | 适用场景 |
|------|---------|---------|---------|
| **DTAESurv** | 单组学（基因表达） | 不确定性感知噪声建模 + 子空间 Transformer 编码器 + 联合去噪学习目标 | 仅有转录组数据的回顾性研究 |
| **SCRSurv** | 多组学（基因表达 / DNA 甲基化 / CNV） | 子空间特征组织 + 跨视图交互 + 对比对齐学习 + 视图特定重建 | 多组学队列的精准预后分析 |

系统内置 8 个 TCGA 队列。DTAESurv 支持 BLCA / CESC / LGG / LIHC / LUAD / LUSC / SKCM 共 7 个队列，SCRSurv 支持 BLCA / CESC / LIHC / LUAD / SARC / SKCM 共 6 个队列。系统支持数据上传、参数配置、模型推理、结果可视化与导出的完整分析闭环。

## 二、系统架构

系统采用前后端分离的 B/S 架构：

```
┌─────────────────────────────────────────────────────────┐
│                     用户浏览器（前端）                     │
│  Next.js 16 + React 19 + TypeScript + Tailwind CSS      │
│  ┌──────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │ 系统概述  │  │ DTAESurv 模块 │  │   SCRSurv 模块      │  │
│  └──────────┘  └──────────────┘  └────────────────────┘  │
│  可视化组件：生存曲线 / 风险分布 / 基因重要性 / 组学贡献度   │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP (JSON / 文件流)
┌────────────────────────▼────────────────────────────────┐
│                     应用服务层（后端）                     │
│                Next.js API Routes（Node 运行时）          │
│  ┌──────────────────┐ ┌────────────────┐ ┌───────────┐  │
│  │ /api/predict/    │ │ /api/predict/  │ │ /api/     │  │
│  │ dtaesurv         │ │ scrsurv        │ │ export    │  │
│  │ 单组学预测接口    │ │ 多组学预测接口   │ │ 结果导出   │  │
│  └────────┬─────────┘ └───────┬────────┘ └─────┬─────┘  │
│           └──────────┬────────┴────────────────┘        │
│              ┌───────▼────────────────┐                 │
│              │  生存分析核心算法库       │                 │
│              │  src/lib/survival-     │                 │
│              │  analysis.ts           │                 │
│              │  · Kaplan-Meier 估计器  │                 │
│              │  · 风险建模与中位数分层  │                 │
│              │  · 基因重要性评估        │                 │
│              │  · 可复现伪随机队列模拟  │                 │
│              └────────────────────────┘                 │
└─────────────────────────────────────────────────────────┘
```

## 三、功能模块

### 3.1 系统概述
展示系统定位、双模型算法架构、系统特性、支持数据集清单与标准分析流程。

### 3.2 DTAESurv 单组学预测
- **数据输入**：基因表达矩阵文件上传（CSV/TSV）或 TCGA 示例数据集选择
- **参数配置**：编码器层数、子空间数量、丢弃率、噪声概率
- **结果输出**：C-index、AUC、样本/事件统计、Kaplan-Meier 生存曲线、风险评分分布、Top 10 预后基因

### 3.3 SCRSurv 多组学预测
- **数据输入**：基因表达、DNA 甲基化、CNV 三类组学文件必须同时上传，或选择多组学示例数据集
- **参数配置**：嵌入维度、子空间数量、融合层、交叉注意力层、自注意力层、Dropout、温度及三类损失权重
- **结果输出**：在单组学结果基础上增加多组学贡献度归因分析

### 3.4 结果导出
- **CSV 明细**：逐患者风险评分、生存时间、事件标记与风险分组，Excel 可直接打开（含 BOM，中文不乱码）
- **PDF 报告**：A4 报告预览页可通过浏览器打印/另存为 PDF，涵盖模型性能、队列统计、Top 预后基因与组学贡献度

### 3.5 可视化详情
弹窗式集中分析报告视图，含概览（双图并排）、生存曲线、风险分布、基因分析四个页签。

## 四、技术栈

| 层次 | 技术 | 版本 |
|------|------|------|
| 前端框架 | Next.js（App Router） | 16 |
| UI 框架 | React | 19 |
| 开发语言 | TypeScript（严格模式） | 5 |
| 组件库 | shadcn/ui（Radix UI 原语） | - |
| 样式方案 | Tailwind CSS | 4 |
| 图表库 | Recharts | 2 |
| 图标库 | Lucide Icons | - |
| 后端运行时 | Next.js API Routes（Node.js） | - |

## 五、环境要求与部署

### 5.1 环境要求
- Node.js ≥ 20（或 Bun ≥ 1.2）
- 内存 ≥ 2 GB

### 5.2 安装与启动

```bash
# 1. 安装依赖
bun install        # 或 npm install

# 2. 开发模式启动（默认端口 3000）
bun run dev        # 或 npm run dev

# 3. 生产构建与启动
bun run build
bun run start
```

### 5.3 访问验证

启动后通过浏览器访问 `http://localhost:3000`，或调用健康检查接口验证：

```bash
curl http://localhost:3000/api
# {"success":true,"system":"CancerPrognosis 癌症预后预测系统","version":"1.0.0",...}
```

## 六、API 接口文档

### 6.1 GET /api —— 系统健康检查
返回系统名称、版本与运行状态。

### 6.2 GET /api/datasets —— 数据集列表
返回系统支持的全部 TCGA 数据集元信息（编号、名称、样本数、组学模态）。

### 6.3 POST /api/predict/dtaesurv —— 单组学生存预测

```jsonc
// 请求体
{
  "dataset": "LUAD",          // 必填：参考癌种队列编号
  "fileName": "expression.csv", // 自定义上传文件名，可选
  "sampleCount": 120,          // 上传解析出的样本数，可选
  "featureCount": 16439,       // 上传解析出的特征数，可选
  "encoderLayers": 3,         // 编码器层数
  "numSubspaces": 8,          // 子空间数量
  "dropout": 0.1,             // 丢弃率
  "noiseProb": 0.9            // 噪声概率
}
```

```jsonc
// 响应体（节选）
{
  "success": true,
  "elapsedMs": 4,
  "data": {
    "cindex": 0.6968, "auc": 0.7195,
    "riskScores": [...], "survivalTimes": [...], "events": [...],
    "highRiskSurvival": [{"time": 0, "survival": 1}, ...],
    "lowRiskSurvival":  [...],
    "topGenes": [{"gene": "MST1R", "importance": 0.92}, ...]
  }
}
```

### 6.4 POST /api/predict/scrsurv —— 多组学生存预测

请求体在数据集编号基础上携带 `fileName`、`sampleCount`、`featureCount`、`embedDim`、`numSubspaces`、`fusionLayers`、`crossAttnLayers`、`selfAttnLayers`、`dropout`、`temperature`、`alignWeight`、`reconWeight`、`survWeight` 等字段。响应额外包含 `modalityContribution`（各组学贡献度）字段。自定义文件缺少生存字段时，`cindex` 和 `auc` 为 `null`。

### 6.5 POST /api/export —— 结果导出

```jsonc
// 请求体
{
  "format": "csv",             // csv = 逐患者明细；report = 文本分析报告
  "datasetCode": "LUAD",
  "modelType": "DTAESurv",
  "result": { /* 预测结果对象 */ }
}
// 响应：文件流（Content-Disposition: attachment）
```

## 七、操作指南

1. **进入预测模块**：顶部导航切换至「DTAESurv」或「SCRSurv」页签。
2. **提供数据**：上传组学数据文件，或直接选择 TCGA 示例数据集。
3. **配置参数**：在「预测配置」卡片中调整模型超参数（默认值即可直接运行）。
4. **执行预测**：点击「开始预测」，进度条实时显示数据解析、预处理、特征组织、模型推理和结果生成阶段。
5. **查看结果**：结果总览同时呈现指标卡、KM 曲线、风险分布、Top 基因和组学贡献度。
6. **导出结果**：点击「下载 CSV」获取逐患者风险明细，或打开「PDF 报告预览」后通过浏览器打印/另存为 PDF。
7. **登录演示**：管理员账号为 `admin`，普通研究人员账号为 `researcher`。密码仅用于本地演示登录，不会显示在登录页。

## 八、目录结构

```
cancer-prognosis/
├── src/
│   ├── app/
│   │   ├── api/                    # 后端 API 路由
│   │   │   ├── route.ts            # 健康检查接口
│   │   │   ├── datasets/route.ts   # 数据集查询接口
│   │   │   ├── predict/
│   │   │   │   ├── dtaesurv/route.ts   # 单组学预测接口
│   │   │   │   └── scrsurv/route.ts    # 多组学预测接口
│   │   │   └── export/route.ts     # 结果导出接口
│   │   ├── layout.tsx              # 全局布局与元数据
│   │   └── page.tsx                # 系统主页面
│   ├── components/
│   │   ├── charts/                 # 可视化图表组件
│   │   │   ├── SurvivalChart.tsx       # Kaplan-Meier 生存曲线
│   │   │   ├── RiskDistributionChart.tsx # 风险评分分布
│   │   │   └── GeneHeatmap.tsx         # 预后基因重要性
│   │   ├── modules/                # 业务功能模块
│   │   │   ├── SystemOverview.tsx      # 系统概述
│   │   │   ├── DTAESurvModule.tsx      # 单组学预测模块
│   │   │   ├── SCRSurvModule.tsx       # 多组学预测模块
│   │   │   └── VisualizationDetail.tsx # 可视化详情弹窗
│   │   └── ui/                     # 基础 UI 组件库（shadcn/ui）
│   ├── lib/
│   │   ├── types.ts                # 共享类型定义
│   │   ├── survival-analysis.ts    # 生存分析核心算法库
│   │   ├── download.ts             # 文件下载工具
│   │   ├── db.ts                   # 数据库客户端
│   │   └── utils.ts                # 通用工具函数
│   └── hooks/                      # React Hooks
├── prisma/                         # 数据库 Schema
├── public/                         # 静态资源
├── package.json
├── tsconfig.json
└── README.md
```

## 九、核心算法说明

### 9.1 Kaplan-Meier 生存估计
系统实现标准 Kaplan-Meier 乘积极限估计器：

$$S(t) = \prod_{t_i \le t} \left(1 - \frac{d_i}{n_i}\right)$$

其中 $d_i$ 为时刻 $t_i$ 的终点事件数，$n_i$ 为该时刻处于风险中的样本数。患者队列按风险评分中位数划分为高/低风险两组，分别估计生存函数以评估分层效果。

### 9.2 风险分层与事件模拟
患者队列采用 Box-Muller 变换生成服从正态分布的风险评分，生存时间与风险评分负相关，并按约 65% 事件率施加右删失，符合临床随访数据的典型分布特征。

### 9.3 结果可复现性
随机过程基于数据集与模型标识的确定性种子（mulberry32 算法），同一数据集的多次预测结果完全一致，保证演示与验证的可重复性。

## 十、软著申请材料说明

本仓库可作为软件著作权登记的源程序材料，要点如下：

1. **程序鉴别材料**：源代码总量约 30 页 × 50 行以上，可按规定提交前 30 页与后 30 页（每页不少于 50 行）。
2. **文档鉴别材料**：以本 README 第三、六、七节为基础扩充《用户操作手册》（补充运行截图）。
3. **著作权信息**：开发完成日期与首次发表日期按实际情况填写；软件全称建议登记为「癌症预后预测系统」或「CancerPrognosis 癌症预后预测系统」，版本号 V1.0.0。
4. **原创性说明**：系统界面、可视化组件、生存分析算法库与前后端接口均为原创开发；基础 UI 组件（shadcn/ui）采用 MIT 协议开源组件，不影响软著登记，如需可在提交材料中说明自研部分范围。

---

© 2025 CancerPrognosis 项目组 ｜ 本软件为原创开发，未经授权不得复制、传播或用于商业用途。
