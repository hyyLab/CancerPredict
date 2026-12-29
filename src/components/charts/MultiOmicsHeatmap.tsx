'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, LabelList } from 'recharts'

interface MultiOmicsHeatmapProps {
  compact?: boolean
  data: { modality: string; contribution: number }[]
}

export default function MultiOmicsHeatmap({ data, compact = false }: MultiOmicsHeatmapProps) {
  const colors = ['#3b82f6', '#a855f7', '#10b981']

  const pieData = data.map((item, index) => ({
    name: item.modality,
    value: item.contribution * 100,
    fill: colors[index]
  }))

  if (compact) {
    return (
      <div className="h-[246px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={pieData} layout="vertical" margin={{ top: 4, right: 60, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis type="number" domain={[0, 50]} tickFormatter={(value) => `${value}%`} tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="name" width={86} tick={{ fontSize: 13 }} />
            <Bar dataKey="value" barSize={32} radius={[0, 5, 5, 0]} isAnimationActive={false}>
              {pieData.map((item) => <Cell key={item.name} fill={item.fill} />)}
              <LabelList dataKey="value" position="right" offset={8} fill="#334155" fontSize={14}
                formatter={(value) => `${Number(value).toFixed(1)}%`} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Bar Chart */}
      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={data} 
            layout="vertical"
            margin={{ top: 20, right: 30, left: 80, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={true} vertical={false} />
            <XAxis 
              type="number"
              domain={[0, 1]}
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
            />
            <YAxis 
              type="category"
              dataKey="modality"
              tick={{ fontSize: 12 }}
            />
            <Tooltip 
              formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, '贡献度']}
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #e2e8f0',
                borderRadius: '8px'
              }}
            />
            <Bar dataKey="contribution" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={colors[index]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Pie Chart */}
      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={2}
              dataKey="value"
              label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
              labelLine={true}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number) => [`${value.toFixed(1)}%`, '贡献度']}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Contribution Cards */}
      <div className="md:col-span-2 grid gap-3 sm:grid-cols-3">
        {data.map((item, index) => (
          <div 
            key={index}
            className="flex items-center justify-between rounded-lg border p-3"
            style={{ borderColor: colors[index] + '40' }}
          >
            <div className="flex items-center gap-2">
              <div 
                className="h-3 w-3 rounded-full" 
                style={{ backgroundColor: colors[index] }}
              />
              <span className="font-medium text-sm">{item.modality}</span>
            </div>
            <span 
              className="text-lg font-bold"
              style={{ color: colors[index] }}
            >
              {(item.contribution * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
