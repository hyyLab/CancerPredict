/**
 * @module 癌症预后预测系统 - 风险评分分布图
 * @description 将患者风险评分按等宽区间分箱统计并绘制直方图，
 *              标注中位数分层阈值，支持紧凑模式
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

import { riskMedian } from '@/lib/survival-analysis'

interface RiskDistributionChartProps {
  riskScores: number[]
  compact?: boolean
}

export default function RiskDistributionChart({ riskScores, compact = false }: RiskDistributionChartProps) {
  if (!riskScores.length) return null
  const min = Math.min(...riskScores)
  const max = Math.max(...riskScores)
  const binCount = max === min ? 1 : 20
  const binWidth = (max - min) / binCount || 1
  const bins = Array.from({ length: binCount }, (_, index) => ({
    midPoint: min === max ? min : min + (index + 0.5) * binWidth,
    count: 0,
  }))
  // Include the maximum score in the last bin.
  const binFor = (value: number) => bins[Math.min(binCount - 1, Math.floor((value - min) / binWidth))]
  for (const score of riskScores) binFor(score).count++
  const median = riskMedian(riskScores)
  const tick = { fontSize: compact ? 12 : 14, fill: '#475569' }

  return (
    <div className="w-full min-w-0" style={{ height: compact ? 230 : 350 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={bins} margin={{ top: 32, right: 20, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="midPoint" tick={tick} tickFormatter={(value) => value.toFixed(2)}
            interval="equidistantPreserveStart" height={42} tickLine={false}
            label={{ value: '风险评分', position: 'insideBottom', offset: 0, ...tick }} />
          <YAxis allowDecimals={false} tick={tick} tickLine={false} width={60}
            label={{ value: '样本数', angle: -90, position: 'insideLeft', textAnchor: 'middle', ...tick }} />
          <Tooltip formatter={(value) => [value, '样本数']}
            labelFormatter={(label) => `区间中点 ${Number(label).toFixed(3)}`} />
          <ReferenceLine x={binFor(median).midPoint} stroke="#b45309" strokeDasharray="5 4"
            isFront strokeWidth={2}
            label={{ value: `中位数 ${median.toFixed(3)}`, position: 'top', fill: '#92400e', fontSize: 13 }} />
          <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
