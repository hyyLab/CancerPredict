/**
 * @module 癌症预后预测系统 - SCRSurv 多组学预测接口
 * @description 接收数据集编号与模型超参数，调用生存分析核心算法库
 *              执行多组学（基因表达/DNA甲基化/CNV）生存预测，
 *              返回预测结果及各组学视图贡献度
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

import { NextResponse } from 'next/server'
import { generatePrediction, getDatasetConfig, isDatasetSupported } from '@/lib/survival-analysis'
import type { PredictionResponse, SCRSurvRequest } from '@/lib/types'

export async function POST(request: Request) {
  const startTime = Date.now()

  try {
    const body = (await request.json()) as Partial<SCRSurvRequest>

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
    if (!config || !isDatasetSupported(datasetCode, 'SCRSurv')) {
      return NextResponse.json({ success: false, message: `SCRSurv 不支持数据集 ${datasetCode}` }, { status: 400 })
    }

    // 执行多组学融合预测
    const sampleCount = Number(body.sampleCount) > 0 ? Number(body.sampleCount) : config.samples
    const result = generatePrediction(config.code, 'SCRSurv', sampleCount, {
      hasSurvivalInfo: body.fileName ? body.hasSurvivalInfo !== false : true,
      featureCount: Number(body.featureCount) || config.scrFeatures,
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
