
"use client";

import type { CacheBlock, CacheLayerData, SimData } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface BlockCellProps {
  block: CacheBlock;
}

function BlockCell({ block }: BlockCellProps) {
  const statusColors = {
    idle: "border-transparent bg-muted/30",
    hit: "border-green-400 bg-green-900/50 animate-pulse-fast",
    miss: "border-red-400 bg-red-900/50 animate-pulse-fast",
    evict: "border-yellow-400 bg-yellow-900/50 animate-pulse-fast",
    insert: "border-blue-400 bg-blue-900/50 animate-pulse-fast",
  };
  
  // Heat mapping based on frequency and recency
  const freq = block.freq || 0;
  const last = block.lastUsed || 0;
  // Normalize values (simple clamp)
  const freqNorm = Math.min(1, freq / 10);
  const recentNorm = Math.min(1, last / 1000);
  // Compute a hue: greener for recent hits, redder for old/low freq
  const hue = Math.round(200 - 120 * freqNorm + (recentNorm > 0 ? -40 * (1 - recentNorm) : 0));
  const alpha = Math.max(0.1, Math.min(0.85, 0.25 + freqNorm * 0.6));
  const heatStyle = { backgroundColor: `hsla(${hue}, 70%, 20%, ${alpha})` } as React.CSSProperties;
  const cellStyle = {
    ...heatStyle,
    transition: "background-color 350ms ease, transform 200ms ease, opacity 200ms ease",
  } as React.CSSProperties;
  
  if (!block.valid) {
    return <div className={cn("flex h-9 items-center justify-center rounded-md font-code text-muted-foreground", statusColors[block.status || 'idle'])}>--</div>;
  }

  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              "flex h-9 cursor-default items-center justify-center gap-2 rounded-md border-2 p-1 font-code text-foreground transition-all",
              statusColors[block.status || 'idle']
            )}
            style={cellStyle}
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-green-400" title="Valid"></span>
              {block.dirty && <span className="h-2 w-2 rounded-full bg-amber-400" title="Dirty"></span>}
            </div>
            <span>{block.tag}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent className="font-code bg-background/80 backdrop-blur-sm">
          <p>Tag: {block.tag}</p>
          <p>Valid: {block.valid ? 'Yes' : 'No'}</p>
          <p>Dirty: {block.dirty ? 'Yes' : 'No'}</p>
          <p>Last Used: {block.lastUsed}</p>
          <p>Frequency: {block.freq}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function LayerTable({ layer, ways, kind }: { layer: CacheLayerData[string], ways: number, kind: "L1" | "L2" | "Shared" | "Registers" }) {
  const wayHeaders = Array.from({ length: ways }, (_, i) => `Way ${i}`);
  const barColorClass =
    kind === "Shared"
      ? "bg-cyan-500"
      : kind === "Registers"
      ? "bg-fuchsia-500"
      : kind === "L2"
      ? "bg-blue-500"
      : "bg-green-500";
  
  return (
    <ScrollArea className="h-[400px] w-full">
      <Table>
        <TableHeader className="sticky top-0 bg-card/80 backdrop-blur-sm">
          <TableRow>
            <TableHead className="w-[80px]">Set</TableHead>
            {wayHeaders.map((header) => (
              <TableHead key={header} className="text-center">{header}</TableHead>
            ))}
            <TableHead className="text-right w-[120px]">Occupancy</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {layer.map((set) => {
            const occupied = set.blocks.filter(b => b.valid).length;
            const occupancyPct = ways > 0 ? Math.round((occupied / ways) * 100) : 0;
            return (
              <TableRow key={set.set}>
                <TableCell className="font-medium">{set.set}</TableCell>
                {set.blocks.map((block, index) => (
                  <TableCell key={index} className="text-center p-1.5">
                    <BlockCell block={block} />
                  </TableCell>
                ))}
                {Array.from({ length: ways - set.blocks.length }).map((_, i) => (
                  <TableCell key={`empty-${i}`} className="text-center p-1.5">
                     <div className="flex h-9 items-center justify-center rounded-md bg-muted/30 font-code text-muted-foreground">--</div>
                  </TableCell>
                ))}
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-2 w-24 overflow-hidden rounded bg-muted/40">
                      <div
                        className={cn("h-2 rounded transition-[width,background-color] duration-500 ease-in-out", barColorClass)}
                        style={{ width: `${occupancyPct}%` }}
                      ></div>
                    </div>
                    <span className="text-xs text-muted-foreground">{occupancyPct}%</span>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ScrollArea>
  );
}

interface CacheLayoutProps {
    layers: CacheLayerData;
    config: SimData["meta"]["cache_config"];
}

export default function CacheLayout({ layers, config }: CacheLayoutProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cache Layout</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="l1">
          <TabsList>
            <TabsTrigger value="l1">L1 Cache</TabsTrigger>
            <TabsTrigger value="l2">L2 Cache</TabsTrigger>
            <TabsTrigger value="shared">Shared Memory</TabsTrigger>
            <TabsTrigger value="registers">Registers</TabsTrigger>
          </TabsList>
          <TabsContent value="l1" className="mt-4">
            {layers.L1 && layers.L1.length > 0 ? (
              <LayerTable layer={layers.L1} ways={config.L1.ways} kind="L1" />
            ) : (
              <p className="text-center text-muted-foreground">No L1 cache data available.</p>
            )}
          </TabsContent>
          <TabsContent value="l2" className="mt-4">
            {layers.L2 && layers.L2.length > 0 ? (
              <LayerTable layer={layers.L2} ways={config.L2.ways} kind="L2" />
            ) : (
              <p className="text-center text-muted-foreground">No L2 cache data available.</p>
            )}
          </TabsContent>
          <TabsContent value="shared" className="mt-4">
            {layers.Shared && layers.Shared.length > 0 && config.Shared ? (
              <LayerTable layer={layers.Shared} ways={config.Shared.ways} kind="Shared" />
            ) : (
              <Card className="bg-muted/30">
                <CardHeader>
                  <CardTitle className="text-sm">Shared Memory</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Visualization only. Shared memory is not simulated by the backend yet.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          <TabsContent value="registers" className="mt-4">
            {layers.Registers && layers.Registers.length > 0 && config.Registers ? (
              <LayerTable layer={layers.Registers} ways={config.Registers.ways} kind="Registers" />
            ) : (
              <Card className="bg-muted/30">
                <CardHeader>
                  <CardTitle className="text-sm">Registers</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Visualization only. Registers are not simulated by the backend yet.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
