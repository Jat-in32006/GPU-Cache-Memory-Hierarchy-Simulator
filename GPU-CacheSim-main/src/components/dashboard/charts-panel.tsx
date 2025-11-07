
"use client";

import type { SimStats, StatsHistory } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HitRateChart } from "@/components/dashboard/hitrate-chart";
import { Bar, BarChart, Pie, PieChart, Cell, XAxis, YAxis, Tooltip } from "recharts";
import { ChartContainer, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

interface ChartsPanelProps {
  stats: SimStats;
  history: StatsHistory[];
  className?: string;
}

export default function ChartsPanel({ stats, history, className }: ChartsPanelProps) {

  // L2 Hits are L1 Misses that hit in L2. Global misses are L2 misses.
  const l2Hits = stats.L2.hits;
  const globalMisses = stats.L2.misses;
  const totalAccesses = stats.Global.accesses;
  // L1 hits are just L1 hits. The remainder must be L2 hits or global misses.
  const l1Hits = totalAccesses - l2Hits - globalMisses;


  const accessBreakdownData = [
    {
      name: "Accesses",
      l1Hit: l1Hits > 0 ? l1Hits : 0,
      l2Hit: l2Hits,
      globalMiss: globalMisses,
    },
  ];

  const evictionData = [
    { name: "L1 Evictions", value: stats.L1.evictions, fill: "hsl(var(--chart-1))" },
    { name: "L2 Evictions", value: stats.L2.evictions, fill: "hsl(var(--chart-2))" },
  ];
  
  const totalEvictions = evictionData.reduce((acc, cur) => acc + cur.value, 0);

 const accessBreakdownConfig = {
    l1Hit: {
      label: "L1 Hit",
      color: "hsl(var(--chart-1))",
    },
    l2Hit: {
      label: "L2 Hit",
      color: "hsl(var(--chart-3))",
    },
    globalMiss: {
      label: "Global Miss",
      color: "hsl(var(--chart-5))",
    },
  };
  
  const evictionChartConfig = {
    evictions: {
      label: "Evictions",
    },
    "L1 Evictions": {
        label: "L1 Evictions",
        color: "hsl(var(--chart-1))",
    },
    "L2 Evictions": {
        label: "L2 Evictions",
        color: "hsl(var(--chart-2))",
    }
  };


  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle>Performance Analysis</CardTitle>
        <CardDescription>A live look at simulation performance metrics.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="trend">Hit Rate Trend</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="mt-4">
            <div className="grid grid-cols-1 gap-8">
                <div className="flex flex-col">
                    <p className="text-center text-sm font-medium mb-2">Access Breakdown</p>
                    <ChartContainer config={accessBreakdownConfig} className="h-[150px] w-full">
                       {totalAccesses > 0 ? (
                        <BarChart
                            data={accessBreakdownData}
                            layout="vertical"
                            stackOffset="expand"
                            accessibilityLayer
                             margin={{
                                top: 10,
                                right: 10,
                                left: 10,
                                bottom: 10,
                            }}
                        >
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="name" hide />
                            <Tooltip
                                cursor={false}
                                content={<ChartTooltipContent hideLabel indicator="line" />}
                            />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Bar dataKey="l1Hit" stackId="a" fill="var(--color-l1Hit)" radius={[4, 0, 0, 4]} />
                            <Bar dataKey="l2Hit" stackId="a" fill="var(--color-l2Hit)" />
                            <Bar dataKey="globalMiss" stackId="a" fill="var(--color-globalMiss)" radius={[0, 4, 4, 0]} />
                        </BarChart>
                        ) : (
                             <div className="flex h-[150px] w-full items-center justify-center text-sm text-muted-foreground">
                                No accesses yet.
                            </div>
                        )}
                    </ChartContainer>
                </div>
                <div className="flex flex-col">
                    <p className="text-center text-sm font-medium">Eviction Distribution</p>
                        <ChartContainer config={evictionChartConfig} className="h-[250px] w-full">
                        {totalEvictions > 0 ? (
                            <PieChart>
                                <ChartTooltipContent nameKey="name" hideLabel />
                                <Pie
                                    data={evictionData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    labelLine={false}
                                    label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                                    isAnimationActive={true}
                                >
                                    {evictionData.map((entry) => (
                                        <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                                    ))}
                                </Pie>
                                <ChartLegend />
                            </PieChart>
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                                No evictions yet.
                            </div>
                        )}
                    </ChartContainer>
                </div>
            </div>
          </TabsContent>
          <TabsContent value="trend" className="mt-4">
            <HitRateChart history={history} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
