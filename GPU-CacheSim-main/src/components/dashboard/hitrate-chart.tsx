
"use client"

import type { StatsHistory } from "@/types";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";

const chartConfig = {
  l1: {
    label: "L1 Hit Rate",
    color: "hsl(var(--chart-1))",
  },
  l2: {
    label: "L2 Hit Rate",
    color: "hsl(var(--chart-2))",
  },
};

interface HitRateChartProps {
    history: StatsHistory[];
}

export function HitRateChart({ history }: HitRateChartProps) {
  return (
    <div className="flex flex-col">
        <p className="text-center text-sm font-medium">Hit Rate Over Time</p>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
            {history.length > 0 ? (
                <AreaChart
                    accessibilityLayer
                    data={history}
                    margin={{
                        top: 5,
                        right: 20,
                        left: 20,
                        bottom: 20,
                    }}
                >
                    <CartesianGrid vertical={false} />
                    <XAxis
                        dataKey="step"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => `${value}`}
                        label={{ value: "Access Step", position: "insideBottom", offset: -15 }}
                    />
                    <YAxis
                        tickFormatter={(value) => `${value}%`}
                        domain={[0, 100]}
                        label={{ value: "Hit Rate (%)", angle: -90, position: "insideLeft", offset: -10 }}
                    />
                    <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Area
                        dataKey="l1HitRate"
                        type="natural"
                        fill="var(--color-l1)"
                        fillOpacity={0.4}
                        stroke="var(--color-l1)"
                        stackId="a"
                        name="L1 Hit Rate"
                    />
                    <Area
                        dataKey="l2HitRate"
                        type="natural"
                        fill="var(--color-l2)"
                        fillOpacity={0.4}
                        stroke="var(--color-l2)"
                        stackId="b"
                        name="L2 Hit Rate"
                    />
                </AreaChart>
            ) : (
                <div className="flex h-[250px] w-full items-center justify-center text-muted-foreground">
                    Run a simulation to see hit rate analysis.
                </div>
            )}
        </ChartContainer>
    </div>
  )
}
