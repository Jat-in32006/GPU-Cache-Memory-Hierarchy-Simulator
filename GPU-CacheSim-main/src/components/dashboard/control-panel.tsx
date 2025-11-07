
"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Play, Pause, RotateCcw, StepForward, ChevronsRight } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

interface ControlPanelProps {
  onRun: () => void;
  onPause: () => void;
  onReset: () => void;
  onStep: () => void;
  onSpeedChange: (speed: number) => void;
  isPlaying: boolean;
  isFinished: boolean;
  speed: number;
  traceFileSelected: boolean;
}

export default function ControlPanel({ 
  onRun, 
  onPause, 
  onReset,
  onStep,
  onSpeedChange,
  isPlaying,
  isFinished,
  speed,
  traceFileSelected
}: ControlPanelProps) {

  const canPlay = (traceFileSelected || isFinished) && !isPlaying;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Controls</CardTitle>
        <CardDescription>
          Manage simulation playback and execution.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onRun} disabled={!canPlay && !isFinished} className="w-[110px]">
                <Play className="mr-2" />
                {isFinished ? 'Replay' : (isPlaying ? 'Playing...' : 'Play')}
            </Button>
            <Button variant="outline" onClick={onPause} disabled={!isPlaying} className="w-[110px]">
                <Pause className="mr-2" />
                Pause
            </Button>
            <Button variant="outline" onClick={onReset} className="w-[110px]">
                <RotateCcw className="mr-2" />
                Reset
            </Button>
            <Button variant="outline" onClick={onStep} disabled={isPlaying || isFinished} className="w-[110px]">
                <StepForward className="mr-2" />
                Step
            </Button>
        </div>
        <div className="flex w-full items-center gap-4 sm:w-auto sm:min-w-64">
            <Label htmlFor="speed-slider" className="flex flex-shrink-0 items-center gap-2">
                <ChevronsRight />
                Speed
            </Label>
            <Slider
                id="speed-slider"
                value={[speed]}
                onValueChange={(value) => onSpeedChange(value[0])}
                min={0.5}
                max={10}
                step={0.5}
                className="w-full sm:w-auto"
            />
        </div>
      </CardContent>
    </Card>
  );
}
