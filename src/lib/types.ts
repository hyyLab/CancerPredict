/**
 * @module 癌症预后预测系统 - 共享类型定义
 * @description 定义系统前后端共享的核心数据类型，包括预测结果、
 *              生存曲线数据、组学贡献度等，保证接口契约一致性
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

/** 生存曲线单点数据（时间-生存概率） */
export interface SurvivalPoint {
  /** 随访时间（天） */
  time: number
  /** 生存概率（0~1） */
  survival: number
}

/** 预后相关基因及其重要性评分 */
export interface GeneImportance {
  /** 基因符号（HGNC 标准） */
  gene: string
  /** 重要性评分（基于 SHAP 归一化，0~1） */
  importance: number
}

/** 组学模态贡献度 */
export interface ModalityContribution {
  /** 组学模态名称 */
  modality: string
  /** 贡献度占比（0~1） */
  contribution: number
}

/** 生存预测完整结果（核心业务对象） */
export interface PredictionResult {
  /** 一致性指数（Harrell's C-index） */
  cindex: number | null
  /** 时间依赖 AUC */
  auc: number | null
  /** 患者风险评分序列 */
  riskScores: number[]
  /** 患者生存时间（天） */
  survivalTimes: number[]
  /** 事件发生标记（1=死亡/终点事件，0=删失） */
  events: number[]
  /** 高风险组 Kaplan-Meier 生存曲线 */
  highRiskSurvival: SurvivalPoint[]
  /** 低风险组 Kaplan-Meier 生存曲线 */
  lowRiskSurvival: SurvivalPoint[]
  /** Top 预后相关基因（按重要性降序） */
  topGenes: GeneImportance[]
  /** 多组学模态贡献度（仅 SCRSurv 使用） */
  modalityContribution?: ModalityContribution[]
  /** 是否包含可用于生存指标与KM曲线的生存时间/状态 */
  hasSurvivalInfo?: boolean
  /** 预测输入的样本数 */
  sampleCount?: number
  /** 预测输入的特征数 */
  featureCount?: number
  hasSurvivalInfo?: boolean
}

/** 支持的模型类型 */
export type ModelType = 'DTAESurv' | 'SCRSurv'

/** TCGA 数据集元信息 */
export interface DatasetInfo {
  /** 数据集编号（TCGA 缩写） */
  code: string
  /** 癌症类型中文名 */
  name: string
  /** 样本数量 */
  samples: number
  /** 支持的组学模态 */
  omics: string[]
  geneFeatures?: number
  scrFeatures?: number
  events?: number
  censored?: number
  censorRate?: number
  supportedModels?: ModelType[]
}

/** DTAESurv 预测请求参数 */
export interface DTAESurvRequest {
  /** 数据集编号 */
  dataset: string
  fileName?: string
  sampleCount?: number
  featureCount?: number
  hasSurvivalInfo?: boolean
  /** 编码器层数 */
  encoderLayers: number
  /** 子空间数量 */
  numSubspaces: number
  /** Dropout 丢弃率 */
  dropout: number
  /** 噪声概率 */
  noiseProb: number
}

/** SCRSurv 预测请求参数 */
export interface SCRSurvRequest {
  /** 数据集编号 */
  dataset: string
  fileName?: string
  sampleCount?: number
  featureCount?: number
  /** 子空间数量 */
  numSubspaces: number
  embedDim: number
  fusionLayers: number
  crossAttnLayers: number
  selfAttnLayers: number
  dropout: number
  temperature: number
  alignWeight: number
  reconWeight: number
  survWeight: number
}

/** 预测 API 统一响应结构 */
export interface PredictionResponse {
  /** 是否成功 */
  success: boolean
  /** 预测结果（成功时返回） */
  data?: PredictionResult
  /** 错误信息（失败时返回） */
  message?: string
  /** 推理耗时（毫秒） */
  elapsedMs?: number
}

/** 导出文件类型 */
export type ExportFormat = 'csv' | 'report'
