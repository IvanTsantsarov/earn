'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Bar, ComposedChart, ResponsiveContainer, XAxis, YAxis, Line } from "recharts"

interface StakingStatisticsProps {
  line: string;
  data: {
    from: string;
    to: string;
    ticks: string[];
    s?: number[];
    u?: number[];
    r?: number[];
    f?: number[];
    p?: number[];
    line?: string[]; // Single metric values for "Staking" line data
  }
  req_sent: boolean;
}

export default function StakingStatistics({ data, line, req_sent }: StakingStatisticsProps) {
  const [chartData, setChartData] = useState<any[]>([])

  useEffect(() => {
    if (data) {
      if (line === "Staking" && data.ticks && data.line) {
        // Map ticks to line values for "Staking" mode
        const transformedData = data.ticks.map((date, index) => ({
          date,
          value: parseFloat(data.line![index]), // Convert line values to numbers
        }))
        setChartData(transformedData)
      } else if (data.ticks && data.s && data.u && data.r && data.f && data.p) {
        // Default transformation for multiple metrics
        const transformedData = data.ticks.map((date, index) => ({
          date,
          //@ts-ignore
          stakes: data.s[index],
          //@ts-ignore
          unstakes: data.u[index],
          //@ts-ignore
          rewards: data.r[index],
          //@ts-ignore
          fees: data.f[index],
          //@ts-ignore
          payments: data.p[index]
        }))
        setChartData(transformedData)
      }
    }
  }, [data, line])

  // Check for loading or missing data
  const isLoading = !data || (!data.ticks && !data.line);
  
  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle>Statistics</CardTitle>
        <CardDescription>
          Data from {data.from} to {data.to}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            value: { label: "Staking Amount", color: "hsl(var(--chart-2))" },
            stakes: { label: "Stakes", color: "hsl(var(--chart-2))" },
            unstakes: { label: "Unstakes", color: "hsl(var(--chart-3))" },
            rewards: { label: "Rewards", color: "hsl(var(--chart-4))" },
            fees: { label: "Fees", color: "hsl(var(--chart-5))" },
            payments: { label: "Payments", color: "hsl(var(--chart-6))" },
          }}
          className="h-[500px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            {isLoading ? (
              <div className="flex items-center justify-center h-full text-gray-500 text-lg">
                Loading...
              </div>
            ) : chartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500 text-lg">
                No data found
              </div>
            ) : line === "Staking" && req_sent ? (
              <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => value}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--chart-2))" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                {/* Render single line for "Staking" data */}
                <Line yAxisId="left" type="monotone" dataKey="value" stroke="hsl(var(--chart-2))" />
              </ComposedChart>
            ) : (
              <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => value}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis yAxisId="left" orientation="left" stroke="hsl(var(--chart-2))" />
                <YAxis yAxisId="right" orientation="right" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                {/* Render bars for default data structure */}
                <Bar yAxisId="right" dataKey="stakes" fill="hsl(var(--chart-2))" />
                <Bar yAxisId="right" dataKey="unstakes" fill="hsl(var(--chart-3))" />
                <Bar yAxisId="right" dataKey="rewards" fill="hsl(var(--chart-4))" />
                <Bar yAxisId="right" dataKey="fees" fill="hsl(var(--chart-5))" />
                <Bar yAxisId="right" dataKey="payments" fill="hsl(var(--chart-6))" />
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
