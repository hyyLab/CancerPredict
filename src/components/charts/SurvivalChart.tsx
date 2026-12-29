/**
 * @module 癌症预后预测系统 - Kaplan-Meier 生存曲线图
 * @description 基于分组的生存曲线可视化组件，支持紧凑模式，
 *              展示高风险组与低风险组的生存概率随时间变化趋势
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import type { SurvivalPoint } from '@/lib/types'

interface SurvivalChartProps {
  highRisk: SurvivalPoint[]
  lowRisk: SurvivalPoint[]
  compact?: boolean
}

/** 将两条有序 KM 曲线对齐到随访时间并集，仅在各自随访期内沿用上一次估计。 */
export function alignSurvivalCurves(highRisk: SurvivalPoint[], lowRisk: SurvivalPoint[]) {
  const times = [...new Set([...highRisk, ...lowRisk].map(({ time }) => time))].sort((a, b) => a - b)

  function interpolate(curve: SurvivalPoint[]) {
    const end = curve.at(-1)?.time ?? -1
    let index = -1
    return times.map((time) => {
      while (index + 1 < curve.length && curve[index + 1].time <= time) index++
      return index < 0 || time > end ? null : curve[index].survival
    })
  }

  const high = interpolate(highRisk)
  const low = interpolate(lowRisk)
  return times.map((time, i) => ({ time, highRisk: high[i], lowRisk: low[i] }))
}

export default function SurvivalChart({ highRisk, lowRisk, compact = false }: SurvivalChartProps) {
  const data = alignSurvivalCurves(highRisk, lowRisk)
  const tick = { fontSize: compact ? 12 : 14, fill: '#475569' }

  return (
    <div className="w-full min-w-0" style={{ height: compact ? 230 : 350 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 0, right: 20, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="time"
            type="number"
            domain={[0, 'auto']}
            allowDecimals={false}
            tickCount={7}
            tick={tick}
            tickLine={false}
            height={42}
            label={{ value: '随访时间（天）', position: 'insideBottom', offset: 0, ...tick }}
          />
          <YAxis
            domain={[0, 1]}
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            tick={tick}
            tickLine={false}
            tickFormatter={(value) => `${Math.round(value * 100)}%`}
            width={compact ? 60 : 68}
            label={{ value: '生存概率', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle' }, ...tick }}
          />
          <Tooltip
            formatter={(value, name) => [`${(Number(value) * 100).toFixed(1)}%`, `${name}生存概率`]}
            labelFormatter={(label) => `随访第 ${label} 天`}
            contentStyle={{ border: '1px solid #e2e8f0', borderRadius: 8, fontSize: tick.fontSize }}
          />
          <Legend
            verticalAlign="top"
            iconType="plainline"
            height={compact ? 32 : 40}
            wrapperStyle={{ fontSize: compact ? 13 : 15 }}
          />
          <Line
            type="stepAfter"
            dataKey="highRisk"
            name="高风险组"
            stroke="#dc2626"
            strokeWidth={2.5}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="stepAfter"
            dataKey="lowRisk"
            name="低风险组"
            stroke="#059669"
            strokeWidth={2.5}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
