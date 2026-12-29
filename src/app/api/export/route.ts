/**
 * @module 癌症预后预测系统 - 结果导出接口
 * @description 将预测结果导出为可下载文件。支持两种格式：
 *              - csv    : 逐患者风险明细表（Excel 可直接打开）
 *              - report : 结构化分析报告（纯文本）
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

import { NextResponse } from 'next/server'
import { toAnalysisReport, toPatientCsv } from '@/lib/survival-analysis'
import type { ExportFormat, ModelType, PredictionResult } from '@/lib/types'

interface ExportRequest {
  format: ExportFormat
  datasetCode: string
  modelType: ModelType
  result: PredictionResult
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ExportRequest
    const { format, datasetCode, modelType, result } = body

    // 参数校验
    if (!result || !Array.isArray(result.riskScores) || result.riskScores.length === 0) {
      return NextResponse.json(
        { success: false, message: '导出数据无效：缺少预测结果' },
        { status: 400 }
      )
    }

    const model = modelType === 'SCRSurv' ? 'SCRSurv' : 'DTAESurv'
    const dataset = datasetCode || 'UNKNOWN'

    if (format === 'report') {
      // 分析报告导出（UTF-8 纯文本，添加 BOM 保证 Windows 记事本中文显示）
      const content = '\uFEFF' + toAnalysisReport(result, dataset, model)
      return new NextResponse(content, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${model}_${dataset}_analysis_report.txt"`,
        },
      })
    }

    // 默认：逐患者明细 CSV 导出（添加 BOM 保证 Excel 中文列头不乱码）
    const content = '\uFEFF' + toPatientCsv(result)
    return new NextResponse(content, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${model}_${dataset}_risk_scores.csv"`,
      },
    })
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : '导出服务内部错误',
      },
      { status: 500 }
    )
  }
}
