/**
 * @module 癌症预后预测系统 - 文件下载工具
 * @description 封装结果导出下载逻辑：调用后端导出接口获取文件流，
 *              解析文件名并触发浏览器下载
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

import type { ExportFormat, ModelType, PredictionResult } from './types'

/** 导出请求参数 */
interface ExportPayload {
  format: ExportFormat
  datasetCode: string
  modelType: ModelType
  result: PredictionResult
}

/**
 * 从 Content-Disposition 响应头解析文件名
 * @example attachment; filename="DTAESurv_LUAD_risk_scores.csv"
 */
function parseFilename(disposition: string | null, fallback: string): string {
  if (!disposition) return fallback
  const match = disposition.match(/filename="?([^";]+)"?/i)
  return match ? match[1] : fallback
}

/**
 * 调用后端导出接口并触发浏览器下载
 *
 * @param payload 导出请求参数（格式 / 数据集 / 模型 / 预测结果）
 * @throws 网络异常或后端返回错误时抛出异常，由调用方提示用户
 */
export async function downloadExport(payload: ExportPayload): Promise<void> {
  const response = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error('导出请求失败，请稍后重试')
  }

  const blob = await response.blob()
  const filename = parseFilename(
    response.headers.get('Content-Disposition'),
    `CancerPrognosis_export.${payload.format === 'csv' ? 'csv' : 'txt'}`
  )

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
