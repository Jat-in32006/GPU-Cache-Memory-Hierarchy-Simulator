
"use client";

import { useEffect, useRef } from "react";
import type { SimEvent } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import AddressBreakdown from "./address-breakdown";
import type { SimData } from "@/types";
import { cn } from "@/lib/utils";

interface EventLoggerProps {
  events: SimEvent[];
  currentStep: number;
  config: SimData["meta"]["cache_config"];
}

export default function EventLogger({ events, currentStep, config }: EventLoggerProps) {
  const currentEvent = events[currentStep - 1] || null;
  const eventString = currentEvent ? JSON.stringify(currentEvent, null, 2) : "No event processed yet.";
  const logScrollRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeItemRef.current && logScrollRef.current) {
        const scrollContainer = logScrollRef.current;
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
  }, [currentStep]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Event Log & Analysis</CardTitle>
        <CardDescription>
          A log of all simulation events and an analysis of the current step.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
                 <h4 className="font-medium text-sm">Event Log</h4>
                 <Card className="h-[400px]">
                    <CardContent className="p-0">
                    <ScrollArea className="h-[400px]" ref={logScrollRef}>
                         <div className="p-4 space-y-2 font-code text-sm">
                            {events.length === 0 ? (
                                <div className="flex h-[350px] items-center justify-center text-muted-foreground">
                                    <p>Run simulation to see event log.</p>
                                </div>
                            ): (
                                events.map((event, index) => (
                                    <div
                                        key={index}
                                        ref={index === currentStep - 1 ? activeItemRef : null}
                                        className={cn(
                                        "flex justify-between rounded-md p-2 transition-colors",
                                        index === currentStep - 1 ? "bg-accent text-accent-foreground" : "bg-transparent hover:bg-muted/50",
                                        index < currentStep - 1 ? "text-muted-foreground opacity-70" : ""
                                        )}
                                    >
                                        <span>{`[${index.toString().padStart(2, '0')}] ${event.op} 0x${event.addr.toString(16)}`}</span>
                                        <span className={cn(event.hit ? "text-green-400" : "text-red-400")}>
                                            {event.layer} {event.hit ? "Hit" : "Miss"}
                                        </span>
                                    </div>
                                ))
                            )}
                         </div>
                    </ScrollArea>
                    </CardContent>
                 </Card>
            </div>
            <div className="space-y-4">
                <h4 className="font-medium text-sm">Current Event Analysis</h4>
                <div className="h-24 rounded-md border bg-muted p-4">
                    <p className="text-sm text-foreground">
                    {currentEvent?.explanation || "Waiting for next event..."}
                    </p>
                </div>

                {currentEvent && config && (
                    <AddressBreakdown event={currentEvent} config={config} />
                )}

                <Accordion type="single" collapsible>
                    <AccordionItem value="item-1">
                    <AccordionTrigger className="text-sm">
                        View Raw Event JSON
                    </AccordionTrigger>
                    <AccordionContent>
                        <ScrollArea className="h-60 w-full rounded-md border bg-muted/50 p-4">
                        <pre className="text-sm font-code text-foreground">
                            {eventString}
                        </pre>
                        </ScrollArea>
                    </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
