
"use client";

import * as LucideIcons from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "../ui/button";
import { HelpCircle, BrainCircuit, BookCheck } from "lucide-react";
import { Separator } from "../ui/separator";
import { ScrollArea } from "../ui/scroll-area";

type IconName = keyof typeof LucideIcons;

const Icon = ({ name, className }: { name: IconName; className: string }) => {
  const LucideIcon = LucideIcons[name];
  if (!LucideIcon) return null;
  // @ts-ignore
  return <LucideIcon className={className} />;
};

const helpContent = {
    steps: [
        {
            title: "1. Configure & Load",
            icon: "FileUp",
            description: "First, adjust the L1/L2 cache settings (sets, ways, block size, policy). Then, select a built-in memory trace or upload your own custom trace file to simulate.",
        },
        {
            title: "2. Run the Simulation",
            icon: "Play",
            description: "Click the 'Play' button to begin. You can control the playback speed with the slider, pause, step through events one-by-one, or reset the simulation at any time.",
        },
        {
            title: "3. Analyze the Cache",
            icon: "Search",
            description: "Watch the 'Cache Layout' as blocks change color: green for a hit, red for a miss, and yellow for an eviction. The 'Memory Trace' panel shows the current access.",
        },
        {
            title: "4. Review Performance",
            icon: "LineChart",
            description: "Check the 'Statistics' and 'Performance Analysis' panels to see real-time metrics like hit rate, miss count, and eviction distribution, helping you quantify the cache's efficiency.",
        },
    ],
    concepts: [
         {
            title: "Cache: The Bookshelf",
            icon: "Library",
            description: "The cache is modeled as a 2D array. Think of it like a library with shelves ('Sets') that hold a few books ('Blocks'). It's a hash table where the 'Set Index' is the key to quickly find the right shelf.",
        },
        {
            title: "Eviction Policies: The Rules",
            icon: "MoveRight",
            description: "To decide which block to evict on a miss, policies act like queues or lists. LRU (Least Recently Used) and FIFO (First-In, First-Out) use a Queue-like logic. LFU (Least Frequently Used) uses a Heap-like structure to find the 'least popular' item.",
        },
        {
            title: "Address Breakdown: The Math",
            icon: "Calculator",
            description: "The simulator uses bitwise operations (shifting and masking) to split a memory address into three parts: the Tag (which data?), the Index (which set/shelf?), and the Offset (where in the block is it?).",
        },
    ],
    roadmap: [
        {
            title: "Phase 1: Lit Review & Problem",
            icon: "Search",
            description: "Collect papers (IEEE, ACM, etc.) on GPU cache simulation. Identify a research gap, such as the need for a lightweight, data-structure-focused educational simulator, and define your novel contribution.",
        },
        {
            title: "Phase 2: Design & Implementation",
            icon: "Architecture",
            description: "Implement the cache layers (L1, L2) using fundamental data structures (Queues for LRU/FIFO, Priority Queues for LFU, Hash Tables for sets). Test with various synthetic trace files (sequential, strided, random).",
        },
        {
            title: "Phase 3: Experimental Setup",
            icon: "Beaker",
            description: "Run experiments by varying cache parameters (size, ways, policy). Measure hit/miss ratios and eviction counts. Use the 'Download Results' button to export statistics for your analysis.",
        },
        {
            title: "Phase 4: Results & Analysis",
            icon: "AreaChart",
            description: "Use the charts from this dashboard in your paper. Discuss performance trade-offs (e.g., how changing the eviction policy affects the hit rate). Highlight why this visual tool is effective for education and research.",
        },
        {
            title: "Phase 5: Paper Writing",
            icon: "PenSquare",
            description: "Structure your paper with an Abstract, Introduction, Related Work, Methodology (explaining your simulator's design), Results, and Conclusion. Use screenshots of the visualizer as figures.",
        },
        {
            title: "Phase 6: Submission",
            icon: "Send",
            description: "Target Scopus-indexed journals like 'Journal of Supercomputing' or 'Concurrency and Computation: Practice & Experience'. Format your paper using their template, check for plagiarism, and submit.",
        },
    ]
}


export default function HelpPopover() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon">
          <HelpCircle />
          <span className="sr-only">Help</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <ScrollArea className="h-[500px] p-4">
          <div className="grid gap-4">
            <div className="space-y-2">
              <h4 className="font-medium leading-none">How to Use</h4>
              <p className="text-sm text-muted-foreground">
                A quick guide to using the simulator.
              </p>
            </div>
            <div className="grid gap-2">
                <Accordion type="single" collapsible defaultValue="item-0">
                  {helpContent?.steps.map((step, index) => (
                    <AccordionItem value={`item-${index}`} key={index}>
                      <AccordionTrigger>
                        <div className="flex items-center gap-2">
                          {step.icon && <Icon name={step.icon as IconName} className="h-4 w-4" />}
                          <span>{step.title}</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>{step.description}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
            </div>
            <Separator />
            <div className="space-y-2">
              <h4 className="font-medium leading-none flex items-center gap-2"><BrainCircuit className="h-5 w-5" /> How It Works</h4>
              <p className="text-sm text-muted-foreground">
                Core data structure concepts.
              </p>
            </div>
            <div className="grid gap-2">
                <Accordion type="single" collapsible>
                  {helpContent?.concepts.map((concept, index) => (
                    <AccordionItem value={`concept-${index}`} key={index}>
                      <AccordionTrigger>
                        <div className="flex items-center gap-2">
                          {concept.icon && <Icon name={concept.icon as IconName} className="h-4 w-4" />}
                          <span>{concept.title}</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>{concept.description}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
            </div>
            <Separator />
            <div className="space-y-2">
              <h4 className="font-medium leading-none flex items-center gap-2"><BookCheck className="h-5 w-5" /> Publication Roadmap</h4>
              <p className="text-sm text-muted-foreground">
                Guide to a Scopus-indexed paper.
              </p>
            </div>
            <div className="grid gap-2">
                <Accordion type="single" collapsible>
                  {helpContent?.roadmap.map((item, index) => (
                    <AccordionItem value={`roadmap-${index}`} key={index}>
                      <AccordionTrigger>
                        <div className="flex items-center gap-2">
                          {item.icon && <Icon name={item.icon as IconName} className="h-4 w-4" />}
                          <span>{item.title}</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>{item.description}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
            </div>
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
