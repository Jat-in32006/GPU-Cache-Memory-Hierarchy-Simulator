
import type { LayerStats, SimStats } from "@/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface StatsPanelProps {
  stats: SimStats;
  className?: string;
}

function StatLine({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function LayerSection({ title, layer }: { title: string; layer: LayerStats }) {
  const total = layer.hits + layer.misses;
  const hitRate = total > 0 ? ((layer.hits / total) * 100).toFixed(1) + "%" : "0.0%";
  return (
    <div className="space-y-2">
      <h4 className="font-medium">{title}</h4>
      <StatLine label="Hits" value={layer.hits.toLocaleString()} />
      <StatLine label="Misses" value={layer.misses.toLocaleString()} />
      <StatLine label="Hit Rate" value={hitRate} />
      <StatLine label="Evictions" value={layer.evictions.toLocaleString()} />
    </div>
  );
}

export default function StatsPanel({ stats, className }: StatsPanelProps) {
  const handleExport = () => {
    const data = {
      timestamp: new Date().toISOString(),
      stats,
    };
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(data, null, 2)
    )}`;
    const link = document.createElement("a");
    link.href = jsonString;
    link.download = "simulation-results.json";
    link.click();
  };


  return (
    <Card className={cn(className)}>
      <CardHeader className="flex-row items-center justify-between">
        <div className="space-y-1.5">
            <CardTitle>Simulation Statistics</CardTitle>
            <CardDescription>Aggregated results from the simulation.</CardDescription>
        </div>
        <Button variant="outline" size="icon" onClick={handleExport}>
            <Download className="h-4 w-4" />
            <span className="sr-only">Download Results</span>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <LayerSection title="L1 Cache" layer={stats.L1} />
        <Separator />
        <LayerSection title="L2 Cache" layer={stats.L2} />
        {stats.Shared && (
          <>
            <Separator />
            <LayerSection title="Shared Memory" layer={stats.Shared} />
          </>
        )}
        {stats.Registers && (
          <>
            <Separator />
            <LayerSection title="Registers" layer={stats.Registers} />
          </>
        )}
        <Separator />
        <div className="space-y-2">
            <h4 className="font-medium">Performance Metrics</h4>
            {stats.AMAT !== undefined && (
                <StatLine label="AMAT (cycles)" value={stats.AMAT.toFixed(1)} />
            )}
            <StatLine label="Global Accesses" value={stats.Global.accesses.toLocaleString()} />
        </div>
      </CardContent>
    </Card>
  );
}
