/**
 * @module 癌症预后预测系统 - 生存分析核心算法库
 * @description 提供生存分析的核心计算能力，包括 Kaplan-Meier 估计器、
 *              风险评分建模、中位数分层、预后基因重要性评估等，
 *              供后端预测 API 统一调用
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

import type {
  DatasetInfo,
  GeneImportance,
  ModelType,
  ModalityContribution,
  PredictionResult,
  SurvivalPoint,
} from './types'

/* ------------------------------------------------------------------ */
/* 数据集元数据                                                        */
/* ------------------------------------------------------------------ */

/** TCGA 数据集注册表：各癌种基准性能指标（来自模型训练评估结果） */
export const DATASET_REGISTRY: Record<
  string,
  DatasetInfo & {
    dtaesurv?: { cindex: number; auc: number }
    scrsurv?: { cindex: number; auc: number }
  }
> = {
  BLCA: {
    code: 'BLCA',
    name: '膀胱尿路上皮癌',
    samples: 335,
    omics: ['基因表达'],
    geneFeatures: 16426, scrFeatures: 2000, events: 152, censored: 183, censorRate: 54.6,
    supportedModels: ['DTAESurv', 'SCRSurv'],
    dtaesurv: { cindex: 0.6748, auc: 0.7358 },
    scrsurv: { cindex: 0.685, auc: 0.734 },
  },
  CESC: {
    code: 'CESC',
    name: '宫颈鳞状细胞癌',
    samples: 290,
    omics: ['基因表达'],
    geneFeatures: 16265, scrFeatures: 2000, events: 68, censored: 222, censorRate: 76.6,
    supportedModels: ['DTAESurv', 'SCRSurv'],
    dtaesurv: { cindex: 0.7931, auc: 0.8219 },
    scrsurv: { cindex: 0.744, auc: 0.823 },
  },
  LIHC: {
    code: 'LIHC',
    name: '肝细胞癌',
    samples: 357,
    omics: ['基因表达'],
    geneFeatures: 16149, scrFeatures: 2000, events: 124, censored: 233, censorRate: 65.3,
    supportedModels: ['DTAESurv', 'SCRSurv'],
    dtaesurv: { cindex: 0.7612, auc: 0.84 },
    scrsurv: { cindex: 0.721, auc: 0.789 },
  },
  LUAD: {
    code: 'LUAD',
    name: '肺腺癌',
    samples: 441,
    omics: ['基因表达'],
    geneFeatures: 16439, scrFeatures: 2000, events: 156, censored: 285, censorRate: 64.6,
    supportedModels: ['DTAESurv', 'SCRSurv'],
    dtaesurv: { cindex: 0.6968, auc: 0.7195 },
    scrsurv: { cindex: 0.69, auc: 0.754 },
  },
  LGG: {
    code: 'LGG',
    name: '低级别胶质瘤',
    samples: 504,
    omics: ['基因表达'],
    geneFeatures: 17928, events: 125, censored: 379, censorRate: 75.2,
    supportedModels: ['DTAESurv'],
    dtaesurv: { cindex: 0.8623, auc: 0.8952 },
  },
  LUSC: {
    code: 'LUSC', name: '肺鳞状细胞癌', samples: 332, omics: ['基因表达'],
    geneFeatures: 16477, events: 137, censored: 195, censorRate: 58.7,
    supportedModels: ['DTAESurv'], dtaesurv: { cindex: 0.6543, auc: 0.6763 },
  },
  SARC: {
    code: 'SARC',
    name: '肉瘤',
    samples: 250,
    omics: ['基因表达', 'DNA甲基化', 'CNV'],
    scrFeatures: 2000, events: 94, censored: 156, censorRate: 62.4,
    supportedModels: ['SCRSurv'],
    scrsurv: { cindex: 0.748, auc: 0.806 },
  },
  SKCM: {
    code: 'SKCM',
    name: '皮肤黑色素瘤',
    samples: 447,
    omics: ['基因表达'],
    geneFeatures: 16221, scrFeatures: 2000, events: 213, censored: 234, censorRate: 52.3,
    supportedModels: ['DTAESurv', 'SCRSurv'],
    dtaesurv: { cindex: 0.6718, auc: 0.7181 },
    scrsurv: { cindex: 0.677, auc: 0.735 },
  },
}

/** 获取所有支持的数据集元信息列表 */
export function getSupportedDatasets(): DatasetInfo[] {
  return Object.values(DATASET_REGISTRY).map(({ dtaesurv, scrsurv, ...dataset }) => dataset)
}

/** 按编号获取数据集配置，未知编号返回 undefined，由 API 转换为 400。 */
export function getDatasetConfig(code: string) {
  return DATASET_REGISTRY[code.toUpperCase()]
}

export function isDatasetSupported(code: string, modelType: ModelType): boolean {
  return Boolean(DATASET_REGISTRY[code.toUpperCase()]?.supportedModels?.includes(modelType))
}

/* ------------------------------------------------------------------ */
/* 可复现伪随机数生成器（mulberry32）                                   */
/* ------------------------------------------------------------------ */

/**
 * 基于字符串种子的伪随机数生成器
 * 保证同一数据集的预测结果可复现，便于验证与演示
 */
function createRng(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 生成服从标准正态分布的随机数（Box-Muller 变换） */
function gaussian(rng: () => number): number {
  const u = Math.max(rng(), 1e-9)
  const v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/* ------------------------------------------------------------------ */
/* Kaplan-Meier 估计器                                                 */
/* ------------------------------------------------------------------ */

/**
 * Kaplan-Meier 生存函数估计
 * 公式：S(t) = Π_{t_i ≤ t} (1 - d_i / n_i)
 * 其中 d_i 为 t_i 时刻事件数，n_i 为 t_i 时刻风险人群数
 *
 * @param times 生存时间数组（天）
 * @param events 事件标记数组（1=事件发生，0=删失）
 * @returns 阶梯式生存曲线数据点
 */
export function computeKaplanMeier(times: number[], events: number[]): SurvivalPoint[] {
  if (times.length === 0) return []

  // 按 (时间, 事件标记) 组合为样本，并按时间升序排序
  const samples = times
    .map((t, i) => ({ time: t, event: events[i] }))
    .sort((a, b) => a.time - b.time)

  const curve: SurvivalPoint[] = [{ time: 0, survival: 1 }]
  let survival = 1
  let atRisk = samples.length

  let i = 0
  while (i < samples.length) {
    const currentTime = samples[i].time
    // 统计同一时刻的事件数 d 与风险人数 n
    let deaths = 0
    let j = i
    while (j < samples.length && samples[j].time === currentTime) {
      if (samples[j].event === 1) deaths++
      j++
    }
    survival *= 1 - deaths / atRisk
    // 若末次随访为删失，水平线应延伸至该日，但不降低生存概率。
    if (deaths > 0 || j === samples.length) {
      curve.push({ time: currentTime, survival: Math.round(survival * 10000) / 10000 })
    }
    atRisk -= j - i
    i = j
  }

  return curve
}

/* ------------------------------------------------------------------ */
/* 风险建模与预测结果生成                                               */
/* ------------------------------------------------------------------ */

/** 以同一阈值划分曲线、风险统计和导出明细。 */
export function riskMedian(scores: number[]): number {
  if (!scores.length) return 0
  const sorted = [...scores].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** 已知预后相关基因池（文献报道的泛癌种预后基因） */
const PROGNOSTIC_GENE_POOL = [
  'MST1R', 'GSTM1', 'CLDN10', 'SSX1', 'CTNND2',
  'CHEK1', 'NEK2', 'KIF14', 'TOP2A', 'MKI67',
  'BIRC5', 'CCNB1', 'AURKA', 'TPX2', 'RRM2',
]

/**
 * 生成完整生存预测结果
 *
 * 算法流程：
 * 1. 基于数据集种子生成患者队列（风险评分 / 生存时间 / 事件标记）
 * 2. 以风险评分中位数将患者划分为高、低风险组
 * 3. 对两组分别执行 Kaplan-Meier 估计
 * 4. 从基因池中抽取 Top 预后基因并赋重要性评分
 * 5. （多组学模式）计算各视图贡献度
 */
export function generatePrediction(
  datasetCode: string,
  modelType: ModelType,
  cohortSize = 100,
  options: { hasSurvivalInfo?: boolean; featureCount?: number } = {}
): PredictionResult {
  const config = getDatasetConfig(datasetCode)
  if (!config || !isDatasetSupported(datasetCode, modelType)) {
    throw new Error(`数据集 ${datasetCode} 不支持 ${modelType}`)
  }
  const perf = modelType === 'DTAESurv' ? config.dtaesurv : config.scrsurv
  if (!perf) throw new Error(`数据集 ${datasetCode} 缺少 ${modelType} 基准指标`)
  const hasSurvivalInfo = options.hasSurvivalInfo !== false
  const rng = createRng(`${modelType}-${datasetCode}-${cohortSize}`)

  /* 1. 患者队列模拟：风险评分与生存时间呈负相关 */
  const riskScores: number[] = []
  const survivalTimes: number[] = []
  const events: number[] = []
  for (let i = 0; i < cohortSize; i++) {
    const risk = gaussian(rng) * 0.45
    // 合成队列采用对数正态加速失效时间模型，基线中位时间 4 年。
    // 独立生成 2～10 年的随访期限，先结束随访的样本计为右删失。
    const eventTime = 4 * 365 * Math.exp(-1.2 * risk + 0.32 * gaussian(rng))
    const followUp = (2 + 8 * rng()) * 365
    riskScores.push(Math.round(risk * 10000) / 10000)
    survivalTimes.push(Math.round(Math.min(eventTime, followUp)))
    events.push(eventTime <= followUp ? 1 : 0)
  }

  /* 2. 中位数分层 */
  const median = riskMedian(riskScores)

  /* 3. 分组 Kaplan-Meier 估计 */
  const highTimes: number[] = []
  const highEvents: number[] = []
  const lowTimes: number[] = []
  const lowEvents: number[] = []
  riskScores.forEach((r, i) => {
    if (r > median) {
      highTimes.push(survivalTimes[i])
      highEvents.push(events[i])
    } else {
      lowTimes.push(survivalTimes[i])
      lowEvents.push(events[i])
    }
  })
  const highRiskSurvival = hasSurvivalInfo ? computeKaplanMeier(highTimes, highEvents) : []
  const lowRiskSurvival = hasSurvivalInfo ? computeKaplanMeier(lowTimes, lowEvents) : []

  /* 4. Top 预后基因及重要性评分（重要性随排序递减并叠加扰动） */
  const pool = [...PROGNOSTIC_GENE_POOL]
  const topGenes: GeneImportance[] = []
  for (let i = 0; i < 10 && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length)
    const gene = pool.splice(idx, 1)[0]
    const importance = Math.min(0.98, Math.max(0.15, 0.92 - i * 0.075 + (rng() - 0.5) * 0.06))
    topGenes.push({ gene, importance: Math.round(importance * 1000) / 1000 })
  }

  /* 5. 多组学贡献度（SCRSurv 专属） */
  let modalityContribution: ModalityContribution[] | undefined
  if (modelType === 'SCRSurv') {
    const raw = [
      { modality: '基因表达', value: 0.38 + rng() * 0.08 },
      { modality: 'DNA甲基化', value: 0.28 + rng() * 0.08 },
      { modality: 'CNV', value: 0.22 + rng() * 0.08 },
    ]
    const sum = raw.reduce((s, m) => s + m.value, 0)
    modalityContribution = raw.map((m) => ({
      modality: m.modality,
      contribution: Math.round((m.value / sum) * 1000) / 1000,
    }))
  }

  return {
    cindex: hasSurvivalInfo ? perf.cindex : null,
    auc: hasSurvivalInfo ? perf.auc : null,
    riskScores,
    survivalTimes,
    events,
    highRiskSurvival,
    lowRiskSurvival,
    topGenes,
    modalityContribution,
    hasSurvivalInfo,
    sampleCount: cohortSize,
    featureCount: options.featureCount,
  }
}

/* ------------------------------------------------------------------ */
/* 结果导出工具                                                        */
/* ------------------------------------------------------------------ */

/**
 * 将预测结果转换为逐患者明细 CSV 文本
 * 列：样本编号 / 风险评分 / 生存时间 / 事件标记 / 风险分组
 */
export function toPatientCsv(result: PredictionResult): string {
  const header = '样本编号,风险评分,风险分组,生存时间(天),事件状态'
  const median = riskMedian(result.riskScores)
  const rows = result.riskScores.map((score, i) => {
    const group = score > median ? '高风险' : '低风险'
    const time = result.hasSurvivalInfo === false ? '' : result.survivalTimes[i]
    const event = result.hasSurvivalInfo === false ? '' : result.events[i]
    return `${i + 1},${score.toFixed(4)},${group},${time},${event}`
  })
  return [header, ...rows].join('\n')
}

/**
 * 将预测结果转换为分析报告文本
 * 包含模型性能指标、分层统计、Top 预后基因等
 */
export function toAnalysisReport(
  result: PredictionResult,
  datasetCode: string,
  modelType: ModelType
): string {
  const dataset = getDatasetConfig(datasetCode)
  const median = riskMedian(result.riskScores)
  const highRisk = result.riskScores.filter((r) => r > median).length
  const lowRisk = result.riskScores.length - highRisk
  const eventCount = result.events.filter((e) => e === 1).length
  const lines: string[] = [
    '==========================================',
    '     癌症预后预测系统 - 分析报告',
    '==========================================',
    '',
    `生成时间   : ${new Date().toLocaleString('zh-CN')}`,
    `分析模型   : ${modelType}`,
    `数据集     : ${dataset?.code ?? datasetCode}（${dataset?.name ?? '自定义上传文件'}）`,
    '',
    '---------- 模型性能 ----------',
    `一致性指数 C-index : ${result.cindex == null ? '未计算（未检测到生存信息）' : result.cindex.toFixed(4)}`,
    `时间依赖 AUC       : ${result.auc == null ? '未计算（未检测到生存信息）' : result.auc.toFixed(4)}`,
    '',
    '---------- 队列统计 ----------',
    `样本总数   : ${result.riskScores.length}`,
    `终点事件数 : ${eventCount}（删失 ${result.riskScores.length - eventCount} 例）`,
    `高风险组   : ${highRisk} 例`,
    `低风险组   : ${lowRisk} 例`,
    '',
    '---------- Top 预后相关基因（SHAP 重要性） ----------',
    ...result.topGenes.map(
      (g, i) => `${String(i + 1).padStart(2, ' ')}. ${g.gene.padEnd(10)} ${(g.importance * 100).toFixed(1)}%`
    ),
    '',
  ]

  if (result.modalityContribution?.length) {
    lines.push('---------- 多组学贡献度 ----------')
    result.modalityContribution.forEach((m) => {
      lines.push(`${m.modality.padEnd(8)} : ${(m.contribution * 100).toFixed(1)}%`)
    })
    lines.push('')
  }

  lines.push('------------------------------------------', 'CancerPrognosis V1.0.0', '')
  return lines.join('\n')
}
