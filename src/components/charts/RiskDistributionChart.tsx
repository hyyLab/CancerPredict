/**
 * @module 癌症预后预测系统 - 风险评分分布图
 * @description 将患者风险评分按等宽区间分箱统计并绘制直方图，
 *              标注中位数分层阈值，支持紧凑模式
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

interface RiskDistributionChartProps {
  riskScores: number[]
  compact?: boolean
}

export default function RiskDistributionChart({ riskScores, compact = false }: RiskDistributionChartProps) {
  // Create histogram bins
  const min = Math.min(...riskScores)
  const max = Math.max(...riskScores)
  const binCount = 20
  const binWidth = (max - min) / binCount

  const bins: { range: string; count: number; midPoint: number }[] = []
  for (let i = 0; i < binCount; i++) {
    const binStart = min + i * binWidth
    const binEnd = binStart + binWidth
    const midPoint = (binStart + binEnd) / 2
    const count = riskScores.filter(s => s >= binStart && s < binEnd).length
    bins.push({
      range: `${binStart.toFixed(2)}-${binEnd.toFixed(2)}`,
      count,
      midPoint
    })
  }

  const median = [...riskScores].sort((a, b) => a - b)[Math.floor(riskScores.length / 2)]
  
  const height = compact ? 220 : 350
  const margin = compact 
    ? { top: 10, right: 20, left: 10, bottom: 10 }
    : { top: 20, right: 30, left: 20, bottom: 40 }

  return (
    <div className="w-full overflow-hidden" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={bins} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis 
            dataKey="midPoint"
            tick={{ fontSize: compact ? 9 : 11 }}
            tickFormatter={(value) => value.toFixed(1)}
            label={!compact ? { value: '风险评分', position: 'insideBottom', offset: -15 } : undefined}
          />
          <YAxis 
            tick={{ fontSize: compact ? 10 : 12 }}
            label={!compact ? { value: '患者数量', angle: -90, position: 'insideLeft' } : undefined}
            width={compact ? 30 : 45}
          />
          <Tooltip 
            formatter={(value: number) => [value, '患者数']}
            labelFormatter={(label) => `风险评分: ${Number(label).toFixed(3)}`}
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: compact ? '12px' : '14px'
            }}
          />
          <ReferenceLine 
            x={median} 
            stroke="#f59e0b" 
            strokeWidth={2}
            strokeDasharray="5 5"
            label={!compact ? { value: '中位数', position: 'top', fill: '#f59e0b', fontSize: 12 } : undefined}
          />
          <Bar 
            dataKey="count" 
            fill="#6366f1"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
