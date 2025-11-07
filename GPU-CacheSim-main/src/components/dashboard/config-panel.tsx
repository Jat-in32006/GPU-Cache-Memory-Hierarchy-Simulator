
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SimData, CacheConfig } from "@/types";
import { Button } from "../ui/button";
import { Download, FileUp } from "lucide-react";
import { Separator } from "../ui/separator";

interface ConfigPanelProps {
  config: SimData["meta"]["cache_config"];
  onConfigChange: (newConfig: Partial<SimData["meta"]["cache_config"]>) => void;
  onTraceFileChange: (file: File | null) => void;
  onTraceSelectionChange: (selection: string) => void;
  isSimulating: boolean;
  traceSelection: string;
}

function CacheLevelConfig({
  level,
  config,
  onConfigChange,
  isSimulating,
}: {
  level: "L1" | "L2";
  config: CacheConfig;
  onConfigChange: (level: "L1" | "L2", newConfig: Partial<CacheConfig>) => void;
  isSimulating: boolean;
}) {

  const handleNumberChange = (field: keyof CacheConfig, value: string) => {
    const numValue = parseInt(value, 10);
    // Basic validation: ensure it's a positive power of 2 for sets/ways/block_size if needed, or just > 0
    if (!isNaN(numValue) && numValue > 0) {
       onConfigChange(level, { [field]: numValue });
    }
  };

  return (
    <div className="space-y-4 rounded-md border p-4">
      <h4 className="font-medium">{level} Cache</h4>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-2">
          <Label htmlFor={`${level}-sets`}>Sets</Label>
          <Input id={`${level}-sets`} value={config.sets} type="number" disabled={isSimulating} onChange={(e) => handleNumberChange('sets', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${level}-ways`}>Ways</Label>
          <Input id={`${level}-ways`} value={config.ways} type="number" disabled={isSimulating} onChange={(e) => handleNumberChange('ways', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${level}-block_size`}>Block (B)</Label>
          <Input id={`${level}-block_size`} value={config.block_size} type="number" disabled={isSimulating} onChange={(e) => handleNumberChange('block_size', e.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${level}-policy`}>Eviction Policy</Label>
        <Select
          value={config.policy}
          onValueChange={(value) => onConfigChange(level, { policy: value })}
          disabled={isSimulating}
        >
          <SelectTrigger id={`${level}-policy`}>
            <SelectValue placeholder="Select policy" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="LRU">LRU (Least Recently Used)</SelectItem>
            <SelectItem value="LFU">LFU (Least Frequently Used)</SelectItem>
            <SelectItem value="FIFO">FIFO (First-In, First-Out)</SelectItem>
            <SelectItem value="FIFO-Reinsertion">FIFO with Reinsertion</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}


function AuxMemoryConfig({
  label,
  config,
  onConfigChange,
  isSimulating,
}: {
  label: "Shared" | "Registers";
  config: CacheConfig;
  onConfigChange: (level: "Shared" | "Registers", newConfig: Partial<CacheConfig>) => void;
  isSimulating: boolean;
}) {
  const handleNumberChange = (field: keyof CacheConfig, value: string) => {
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue) && numValue > 0) {
      onConfigChange(label, { [field]: numValue });
    }
  };

  return (
    <div className="space-y-4 rounded-md border p-4">
      <h4 className="font-medium">{label}</h4>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-2">
          <Label htmlFor={`${label}-sets`}>Sets</Label>
          <Input id={`${label}-sets`} value={config.sets} type="number" disabled={isSimulating} onChange={(e) => handleNumberChange('sets', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${label}-ways`}>Ways</Label>
          <Input id={`${label}-ways`} value={config.ways} type="number" disabled={isSimulating} onChange={(e) => handleNumberChange('ways', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${label}-block_size`}>Block (B)</Label>
          <Input id={`${label}-block_size`} value={config.block_size} type="number" disabled={isSimulating} onChange={(e) => handleNumberChange('block_size', e.target.value)} />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">Overrides backend settings for {label.toLowerCase()} if provided.</p>
    </div>
  );
}

export default function ConfigPanel({ 
  config, 
  onConfigChange,
  onTraceFileChange,
  onTraceSelectionChange,
  isSimulating,
  traceSelection,
}: ConfigPanelProps) {

  const handleLevelConfigChange = (level: "L1" | "L2", newLevelConfig: Partial<CacheConfig>) => {
    onConfigChange({ [level]: { ...config[level], ...newLevelConfig } });
  };

  const handleAuxConfigChange = (level: "Shared" | "Registers", newLevelConfig: Partial<CacheConfig>) => {
    onConfigChange({ [level]: { ...(config as any)[level], ...newLevelConfig } });
  };


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    onTraceFileChange(file);
    if(file) onTraceSelectionChange('file');
  };
  
  const handleTraceSelection = (value: string) => {
      onTraceSelectionChange(value);
      if(value !== 'file'){
        onTraceFileChange(null);
      }
  }

  const isFileTrace = traceSelection === 'file';


  return (
    <Card>
      <CardHeader>
        <CardTitle>Configuration</CardTitle>
        <CardDescription>
          Adjust cache parameters and select a memory trace.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4 rounded-md border p-4">
          <h4 className="font-medium">Trace File</h4>
           <div className="space-y-2">
            <Label htmlFor="trace-selection">Select Trace</Label>
             <Select 
              value={traceSelection} 
              onValueChange={handleTraceSelection}
              disabled={isSimulating}
            >
              <SelectTrigger id="trace-selection">
                <SelectValue placeholder="Select a trace" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default (Sample)</SelectItem>
                <SelectItem value="sequential">Sequential Access</SelectItem>
                <SelectItem value="strided">Strided Access</SelectItem>
                <SelectItem value="random">Random Access</SelectItem>
                 <Separator className="my-1" />
                <SelectItem value="file">
                  <span className="flex items-center gap-2">
                    <FileUp className="h-4 w-4" />
                    Upload Custom...
                  </span>
                  </SelectItem>
              </SelectContent>
            </Select>
          </div>
          { isFileTrace && (
            <div className="space-y-2 pt-2">
              <Label htmlFor="trace-file">Upload Trace</Label>
              <div className="flex items-center gap-2">
                <Input 
                  id="trace-file" 
                  type="file" 
                  className="cursor-pointer" 
                  onChange={handleFileChange}
                  disabled={isSimulating}
                />
              </div>
            </div>
          )}
           <div className="pt-2">
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href="/sample.trace" download>
                    <Download className="mr-2"/>
                    Download Sample Trace File
                  </a>
              </Button>
            </div>
        </div>

        {/* Trace File Section */}
        <div className="space-y-4 rounded-md border p-4">
          <h4 className="font-medium">Trace File</h4>
           <div className="space-y-2">
            <Label htmlFor="trace-selection">Select Trace</Label>
             <Select 
              value={traceSelection} 
              onValueChange={handleTraceSelection}
              disabled={isSimulating}
            >
              <SelectTrigger id="trace-selection">
                <SelectValue placeholder="Select a trace" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default (Sample)</SelectItem>
                <SelectItem value="sequential">Sequential Access</SelectItem>
                <SelectItem value="strided">Strided Access</SelectItem>
                <SelectItem value="random">Random Access</SelectItem>
                 <Separator className="my-1" />
                <SelectItem value="file">
                  <span className="flex items-center gap-2">
                    <FileUp className="h-4 w-4" />
                    Upload Custom...
                  </span>
                  </SelectItem>
              </SelectContent>
            </Select>
          </div>
          { isFileTrace && (
            <div className="space-y-2 pt-2">
              <Label htmlFor="trace-file">Upload Trace</Label>
              <div className="flex items-center gap-2">
                <Input 
                  id="trace-file" 
                  type="file" 
                  className="cursor-pointer" 
                  onChange={handleFileChange}
                  disabled={isSimulating}
                />
              </div>
            </div>
          )}
           <div className="pt-2">
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href="/sample.trace" download>
                    <Download className="mr-2"/>
                    Download Sample Trace File
                  </a>
              </Button>
            </div>
        </div>

        {/* L1 and L2 */}
        <CacheLevelConfig 
            level="L1"
            config={config.L1}
            onConfigChange={handleLevelConfigChange}
            isSimulating={isSimulating}
        />
        <CacheLevelConfig 
            level="L2"
            config={config.L2}
            onConfigChange={handleLevelConfigChange}
            isSimulating={isSimulating}
        />

        {/* Shared and Registers */}
        {config.Shared && (
          <AuxMemoryConfig 
            label="Shared"
            config={config.Shared as any}
            onConfigChange={handleAuxConfigChange}
            isSimulating={isSimulating}
          />
        )}
        {config.Registers && (
          <AuxMemoryConfig 
            label="Registers"
            config={config.Registers as any}
            onConfigChange={handleAuxConfigChange}
            isSimulating={isSimulating}
          />
        )}
      </CardContent>
    </Card>
  );
}
