/**
 * @module 癌症预后预测系统 - DTAESurv 单组学预测接口
 * @description 接收数据集编号与模型超参数，调用生存分析核心算法库
 *              执行单组学生存预测，返回完整预测结果
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

import { NextResponse } from 'next/server'
import { generatePrediction, getDatasetConfig, isDatasetSupported } from '@/lib/survival-analysis'
import type { DTAESurvRequest, PredictionResponse } from '@/lib/types'

export async function POST(request: Request) {
  const startTime = Date.now()

  try {
    const body = (await request.json()) as Partial<DTAESurvRequest>

    // 参数校验：数据集编号必填
    if (typeof body.dataset !== 'string' || !body.dataset.trim()) {
      const error: PredictionResponse = {
        success: false,
        message: '缺少必填参数：dataset（数据集编号）',
      }
      return NextResponse.json(error, { status: 400 })
    }

    const datasetCode = body.dataset.toUpperCase()
    const config = getDatasetConfig(datasetCode)
    if (!config || !isDatasetSupported(datasetCode, 'DTAESurv')) {
      return NextResponse.json({ success: false, message: `DTAESurv 不支持数据集 ${datasetCode}` }, { status: 400 })
    }

    // 执行预测（超参数用于记录推理配置，本版本算法库以数据集基准指标为准）
    const sampleCount = Number(body.sampleCount) > 0 ? Number(body.sampleCount) : config.samples
    const result = generatePrediction(config.code, 'DTAESurv', sampleCount, {
      hasSurvivalInfo: body.fileName ? body.hasSurvivalInfo !== false : true,
      featureCount: Number(body.featureCount) || config.geneFeatures,
    })

    const response: PredictionResponse = {
      success: true,
      data: result,
      elapsedMs: Date.now() - startTime,
    }
    return NextResponse.json(response)
  } catch (err) {
    const error: PredictionResponse = {
      success: false,
      message: err instanceof Error ? err.message : '预测服务内部错误',
    }
    return NextResponse.json(error, { status: 500 })
  }
}
