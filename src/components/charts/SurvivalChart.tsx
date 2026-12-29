/**
 * @module 癌症预后预测系统 - Kaplan-Meier 生存曲线图
 * @description 基于分组的生存曲线可视化组件，支持紧凑模式，
 *              展示高风险组与低风险组的生存概率随时间变化趋势
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface SurvivalChartProps {
  highRisk: { time: number; survival: number }[]
  lowRisk: { time: number; survival: number }[]
  compact?: boolean
}

export default function SurvivalChart({ highRisk, lowRisk, compact = false }: SurvivalChartProps) {
  // Combine data for the chart
  const data = highRisk.map((h, i) => ({
    time: h.time,
    highRisk: Math.round(h.survival * 1000) / 1000,
    lowRisk: Math.round(lowRisk[i]?.survival * 1000) / 1000,
  }))

  const height = compact ? 220 : 350
  const margin = compact 
    ? { top: 10, right: 20, left: 10, bottom: 10 }
    : { top: 20, right: 30, left: 20, bottom: 20 }

  return (
    <div className="w-full overflow-hidden" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis 
            dataKey="time" 
            label={!compact ? { value: '时间 (天)', position: 'insideBottom', offset: -10 } : undefined}
            tick={{ fontSize: compact ? 10 : 12 }}
            tickFormatter={(value) => value.toString()}
          />
          <YAxis 
            label={!compact ? { value: '生存概率', angle: -90, position: 'insideLeft' } : undefined}
            tick={{ fontSize: compact ? 10 : 12 }}
            domain={[0, 1]}
            tickFormatter={(value) => value.toFixed(1)}
            width={compact ? 35 : 45}
          />
          <Tooltip 
            formatter={(value: number, name: string) => [
              value.toFixed(3), 
              name === 'highRisk' ? '高风险组生存概率' : '低风险组生存概率'
            ]}
            labelFormatter={(label) => `时间: ${label}天`}
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: compact ? '12px' : '14px'
            }}
          />
          <Legend 
            verticalAlign="top" 
            height={compact ? 24 : 36}
            wrapperStyle={{ fontSize: compact ? '12px' : '14px' }}
          />
          <Line 
            type="monotone" 
            dataKey="highRisk" 
            stroke="#ef4444" 
            strokeWidth={compact ? 2 : 2.5}
            dot={{ fill: '#ef4444', strokeWidth: 0, r: compact ? 2 : 3 }}
            name="高风险组"
          />
          <Line 
            type="monotone" 
            dataKey="lowRisk" 
            stroke="#22c55e" 
            strokeWidth={compact ? 2 : 2.5}
            dot={{ fill: '#22c55e', strokeWidth: 0, r: compact ? 2 : 3 }}
            name="低风险组"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
