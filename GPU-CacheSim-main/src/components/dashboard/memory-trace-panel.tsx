
"use client";

import { useEffect, useRef } from "react";
import type { SimEvent } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { SidebarMenuSkeleton } from "@/components/ui/sidebar";

interface MemoryTracePanelProps {
  events: SimEvent[];
  currentStep: number;
}

export default function MemoryTracePanel({ events, currentStep }: MemoryTracePanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeItemRef.current && scrollRef.current && events.length > 0 && currentStep > 0) {
        const scrollContainer = scrollRef.current;
        const activeItem = activeItemRef.current;
        const containerHeight = scrollContainer.clientHeight;
        const itemTop = activeItem.offsetTop;
        const itemHeight = activeItem.clientHeight;
        
        const scrollTop = itemTop - (containerHeight / 2) + (itemHeight / 2);
        
        scrollContainer.scrollTo({
            top: scrollTop,
            behavior: 'smooth'
        });
    }
  }, [currentStep, events]);


  return (
    <Card>
      <CardHeader>
        <CardTitle>Memory Trace</CardTitle>
        <CardDescription>Memory accesses in the simulation.</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[350px] w-full" ref={scrollRef}>
          <div className="space-y-2 font-code text-sm">
            {events.length === 0 ? (
                <div className="flex h-[330px] flex-col items-center justify-center gap-2 px-2 text-center text-muted-foreground">
                    <p>Load a trace file to see memory accesses.</p>
                </div>
            ) : (
                events.map((event, index) => (
                  <div
                    key={index}
                    ref={index === currentStep -1 ? activeItemRef : null}
                    className={cn(
                      "flex justify-between rounded-md p-2 transition-colors",
                      index === currentStep - 1 ? "bg-accent text-accent-foreground" : "bg-transparent hover:bg-muted/50",
                      index < currentStep - 1 ? "text-muted-foreground opacity-70" : ""
                    )}
                  >
                    <span>{`[${index.toString().padStart(2, '0')}] ${event.op} 0x${event.addr.toString(16)}`}</span>
                    {index < currentStep && (
                       <span className={cn(event.hit ? "text-green-400" : "text-red-400")}>
                         {event.layer} {event.hit ? "Hit" : "Miss"}
                       </span>
                    )}
                  </div>
                ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
