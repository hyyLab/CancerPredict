/**
 * @module 癌症预后预测系统 - 系统健康检查接口
 * @description 返回系统运行状态与版本信息，用于部署验证与运维监控
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({
    success: true,
    system: 'CancerPrognosis 癌症预后预测系统',
    version: '1.0.0',
    models: ['DTAESurv', 'SCRSurv'],
    timestamp: new Date().toISOString(),
  })
}
