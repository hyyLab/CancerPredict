/**
 * @module 癌症预后预测系统 - 预后基因重要性图
 * @description 以横向条形图展示预后相关基因的 SHAP 重要性评分排序，
 *              并按重要性区间着色，支持紧凑模式
 * @version 1.0.0
 * @copyright 2025 CancerPrognosis 项目组
 */

'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

interface GeneHeatmapProps {
  genes: { gene: string; importance: number }[]
  compact?: boolean
}

export default function GeneHeatmap({ genes, compact = false }: GeneHeatmapProps) {
  const sortedGenes = [...genes].sort((a, b) => b.importance - a.importance)

  const getBarColor = (importance: number) => {
    if (importance >= 0.8) return '#10b981'
    if (importance >= 0.6) return '#14b8a6'
    if (importance >= 0.4) return '#6366f1'
    return '#8b5cf6'
  }

  const height = compact ? 246 : 350
  const margin = compact 
    ? { top: 4, right: 24, left: 4, bottom: 0 }
    : { top: 20, right: 30, left: 60, bottom: 20 }

  return (
    <div className="w-full space-y-3">
      <div className="w-full overflow-hidden" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={sortedGenes} 
            layout="vertical"
            margin={margin}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={true} vertical={false} />
            <XAxis 
              type="number"
              domain={[0, 1]}
              tick={{ fontSize: compact ? 12 : 13 }}
              label={!compact ? { value: '重要性评分 (SHAP)', position: 'insideBottom', offset: -10 } : undefined}
            />
            <YAxis 
              type="category"
              dataKey="gene"
              tick={{ fontSize: compact ? 12 : 13, fontFamily: 'monospace' }}
              interval={0} width={compact ? 82 : 90}
            />
            <Tooltip 
              formatter={(value: number) => [value.toFixed(3), '重要性']}
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: compact ? '12px' : '14px'
              }}
            />
            <Bar isAnimationActive={false} dataKey="importance" radius={[0, 4, 4, 0]}>
              {sortedGenes.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.importance)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Gene details - only show in non-compact mode */}
      {!compact && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {sortedGenes.slice(0, 5).map((item, index) => (
            <div 
              key={index}
              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800"
            >
              <span className="font-mono text-sm font-medium">{item.gene}</span>
              <span className="text-xs text-slate-500">{(item.importance * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
