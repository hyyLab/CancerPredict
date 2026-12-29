/**
 * @module 癌症预后预测系统 - 数据集查询接口
 * @description 返回系统支持的 TCGA 数据集元信息列表，
 *              供前端数据集选择器动态渲染
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

import { NextResponse } from 'next/server'
import { getSupportedDatasets } from '@/lib/survival-analysis'

export async function GET() {
  return NextResponse.json({
    success: true,
    data: getSupportedDatasets(),
  })
}
