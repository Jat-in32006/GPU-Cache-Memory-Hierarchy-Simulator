
'use client';

import { useState, useEffect, useCallback, useRef } from "react";
import type { SimData, SimEvent, StatsHistory, CacheConfig, Access } from "@/types";
import { produce } from "immer";
import DashboardHeader from "@/components/dashboard/header";
import StatsPanel from "@/components/dashboard/stats-panel";
import ConfigPanel from "@/components/dashboard/config-panel";
import ChartsPanel from "@/components/dashboard/charts-panel";
import CacheLayout from "@/components/dashboard/cache-layout";
import ControlPanel from "@/components/dashboard/control-panel";
import MemoryTracePanel from "@/components/dashboard/memory-trace-panel";
import EventLogger from "@/components/dashboard/event-logger";
import { useToast } from "@/hooks/use-toast";
import { sequentialTrace, stridedTrace, randomTrace } from "@/lib/events";
import { CacheSimulator } from "@/lib/simulator";
import { runSimulation } from "@/lib/backend";

// Default trace data
const defaultAccesses: Access[] = [
  { op: "R", addr: 100 }, { op: "W", addr: 200 }, { op: "R", addr: 100 },
  { op: "R", addr: 300 }, { op: "R", addr: 400 }, { op: "W", addr: 500 },
  { op: "R", addr: 600 }, { op: "R", addr: 200 }
];

const mockDataSets: { [key: string]: Access[] } = {
  default: defaultAccesses,
  sequential: Array.from({ length: 16 }, (_, i) => ({ op: "R", addr: 1000 + i * 64 })),
  strided: Array.from({ length: 16 }, (_, i) => ({ op: "R", addr: 2000 + i * 1024 })),
  random: [ { op: "R", addr: 3001 }, { op: "R", addr: 8023 }, { op: "R", addr: 3001 }, { op: "R", addr: 5412 }, { op: "W", addr: 9999 }, { op: "R", addr: 1234 } ]
};

const createInitialData = (config?: {L1: CacheConfig, L2: CacheConfig, Shared?: CacheConfig, Registers?: CacheConfig}): SimData => {
    const defaultConfig = {
        L1: { sets: 16, ways: 4, block_size: 64, policy: "LRU" },
        L2: { sets: 32, ways: 8, block_size: 64, policy: "LRU" },
        Shared: { sets: 16, ways: 4, block_size: 64, policy: "LRU" },
        Registers: { sets: 16, ways: 8, block_size: 64, policy: "LRU" },
    } as {L1: CacheConfig, L2: CacheConfig, Shared: CacheConfig, Registers: CacheConfig};

    // Merge provided config with defaults so optional Shared/Registers always exist
    const cacheConfig = {
        L1: { ...defaultConfig.L1, ...(config?.L1 || {}) },
        L2: { ...defaultConfig.L2, ...(config?.L2 || {}) },
        Shared: { ...defaultConfig.Shared, ...(config?.Shared || {}) },
        Registers: { ...defaultConfig.Registers, ...(config?.Registers || {}) },
    } as {L1: CacheConfig, L2: CacheConfig, Shared: CacheConfig, Registers: CacheConfig};

    return {
        meta: {
            sim_time_ms: 0,
            trace_file: "N/A",
            cache_config: cacheConfig,
        },
        stats: {
            L1: { hits: 0, misses: 0, evictions: 0 },
            L2: { hits: 0, misses: 0, evictions: 0 },
            Shared: { hits: 0, misses: 0, evictions: 0 },
            Registers: { hits: 0, misses: 0, evictions: 0 },
            Global: { accesses: 0 },
        },
        layers: {
            L1: Array.from({ length: cacheConfig.L1.sets }, (_, i) => ({
                set: i,
                blocks: Array.from({ length: cacheConfig.L1.ways }, () => ({ tag: null, valid: false, dirty: false, lastUsed: 0, freq: 0, status: 'idle', wasHit: false }))
            })),
            L2: Array.from({ length: cacheConfig.L2.sets }, (_, i) => ({
                set: i,
                blocks: Array.from({ length: cacheConfig.L2.ways }, () => ({ tag: null, valid: false, dirty: false, lastUsed: 0, freq: 0, status: 'idle', wasHit: false }))
            })),
            Shared: Array.from({ length: cacheConfig.Shared.sets }, (_, i) => ({
                set: i,
                blocks: Array.from({ length: cacheConfig.Shared.ways }, () => ({ tag: null, valid: false, dirty: false, lastUsed: 0, freq: 0, status: 'idle', wasHit: false }))
            })),
            Registers: Array.from({ length: cacheConfig.Registers.sets }, (_, i) => ({
                set: i,
                blocks: Array.from({ length: cacheConfig.Registers.ways }, () => ({ tag: null, valid: false, dirty: false, lastUsed: 0, freq: 0, status: 'idle', wasHit: false }))
            })),
        },
    };
};

export default function Dashboard() {
    const [simData, setSimData] = useState<SimData>(createInitialData());
    const [isPlaying, setIsPlaying] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [isSimulating, setIsSimulating] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [speed, setSpeed] = useState(1);
    const [traceFile, setTraceFile] = useState<File | null>(null);
    const [traceSelection, setTraceSelection] = useState('default');
    
    const [allEvents, setAllEvents] = useState<SimEvent[]>([]);
    const [statsHistory, setStatsHistory] = useState<StatsHistory[]>([]);
    
    const { toast } = useToast();
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const eventQueueRef = useRef<SimEvent[]>([]);

    const handleReset = useCallback((showToast = true, newConfig?: {L1: CacheConfig, L2: CacheConfig}) => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        
        setIsPlaying(false);
        setIsFinished(false);
        setIsSimulating(false);
        setCurrentStep(0);
        eventQueueRef.current = [];
        setAllEvents([]);
        setStatsHistory([]);
        setSimData(createInitialData(newConfig ? { L1: newConfig.L1!, L2: newConfig.L2! } : { L1: simData.meta.cache_config.L1, L2: simData.meta.cache_config.L2 }));
        
        if(showToast) toast({ title: "Simulation Reset" });
    }, [simData.meta.cache_config, toast]);

    useEffect(() => {
        handleReset(false, { L1: simData.meta.cache_config.L1, L2: simData.meta.cache_config.L2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [simData.meta.cache_config.L1.sets, simData.meta.cache_config.L1.ways, simData.meta.cache_config.L1.block_size, simData.meta.cache_config.L1.policy, simData.meta.cache_config.L2.sets, simData.meta.cache_config.L2.ways, simData.meta.cache_config.L2.block_size, simData.meta.cache_config.L2.policy]);
    
    useEffect(() => {
        handleReset(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [traceFile, traceSelection]);


    const processEvent = useCallback((event: SimEvent) => {
        setAllEvents(prev => [...prev, event]);

        setSimData(produce(draft => {
            draft.layers.L1.forEach(set => set.blocks.forEach(block => block.status = 'idle'));
            draft.layers.L2.forEach(set => set.blocks.forEach(block => block.status = 'idle'));
            if (draft.layers.Shared) draft.layers.Shared.forEach(set => set.blocks.forEach(block => block.status = 'idle'));
            if (draft.layers.Registers) draft.layers.Registers.forEach(set => set.blocks.forEach(block => block.status = 'idle'));

            draft.stats.Global.accesses++;
            if (event.layer === 'L1') {
                if (event.hit) draft.stats.L1.hits++; else draft.stats.L1.misses++;
            } else if (event.layer === 'L2' || event.layer === 'Global') {
                 if (event.hit) draft.stats.L2.hits++; else draft.stats.L2.misses++;
            } else if (event.layer === 'Shared') {
                if (event.hit) draft.stats.Shared!.hits++; else draft.stats.Shared!.misses++;
            } else if (event.layer === 'Registers') {
                if (event.hit) draft.stats.Registers!.hits++; else draft.stats.Registers!.misses++;
            }

            if (event.evicted) {
                // Find which layer eviction happened on from effects
                 const evictionEffect = event.effects.find(e => e.action === 'evict');
                 if(evictionEffect){
                     if (evictionEffect.layer === 'L1') draft.stats.L1.evictions++;
                     else if (evictionEffect.layer === 'L2') draft.stats.L2.evictions++;
                     else if (evictionEffect.layer === 'Shared') draft.stats.Shared!.evictions++;
                     else if (evictionEffect.layer === 'Registers') draft.stats.Registers!.evictions++;
                 }
            }

            event.effects.forEach(effect => {
                const { layer, set, way, action, block } = effect;
                if (draft.layers[layer]?.[set]?.blocks?.[way]) {
                    const targetBlock = draft.layers[layer][set].blocks[way];
                     if (action === 'insert') {
                        Object.assign(targetBlock, { ...block, status: 'insert' });
                    } else if (action === 'update') {
                        Object.assign(targetBlock, { ...block, status: event.hit ? 'hit' : 'miss' });
                    }
                }
                 // Eviction visual is handled by a separate effect for clarity
                 if (action === 'evict') {
                    const targetBlock = draft.layers[layer][set].blocks[way];
                    Object.assign(targetBlock, { ...block, status: 'evict' });
                }
            });
        }));

        setStatsHistory(prev => {
            const newStep = prev.length + 1;
            const currentStats = simData.stats;
            const l1Total = currentStats.L1.hits + currentStats.L1.misses;
            const l1HitRate = l1Total > 0 ? (currentStats.L1.hits / l1Total) * 100 : 0;
            const l2Total = currentStats.L2.hits + currentStats.L2.misses;
            const l2HitRate = l2Total > 0 ? (currentStats.L2.hits / l2Total) * 100 : 0;
            return [...prev, { step: newStep, l1HitRate, l2HitRate }];
        });
        
        setCurrentStep(prev => prev + 1);
    }, [simData.stats]);
    
    const runFromQueue = useCallback(() => {
        if (eventQueueRef.current.length > 0) {
            const nextEvent = eventQueueRef.current.shift();
            if (nextEvent) {
                processEvent(nextEvent);
            }
        } else {
            setIsPlaying(false);
            setIsFinished(true);
            toast({ title: "Simulation Finished" });
        }
    }, [processEvent, toast]);

    useEffect(() => {
        if (isPlaying && eventQueueRef.current.length > 0) {
            timeoutRef.current = setTimeout(runFromQueue, 1000 / speed);
        } else if (isPlaying && eventQueueRef.current.length === 0 && !isSimulating) {
            setIsPlaying(false);
            setIsFinished(true);
            if(allEvents.length > 0) toast({ title: "Simulation Finished" });
        }
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [isPlaying, runFromQueue, speed, toast, isSimulating, allEvents.length]);

    const parseTraceFile = (fileContent: string): Access[] => {
        return fileContent.split('\n').map(line => {
            const parts = line.trim().split(' ');
            if (parts.length < 2) return null;
            const op = parts[0].toUpperCase() as 'R' | 'W';
            const addr = parseInt(parts[1], 16);
            if (op !== 'R' && op !== 'W' || isNaN(addr)) return null;
            return { op, addr };
        }).filter((access): access is Access => access !== null);
    };

    const startSimulation = async () => {
        if (traceSelection === 'file' && !traceFile) {
            toast({ variant: "destructive", title: "No Trace File", description: "Please select a trace file to begin." });
            return;
        }

        handleReset(false, { L1: simData.meta.cache_config.L1, L2: simData.meta.cache_config.L2 });
        setIsSimulating(true);
        toast({ title: "Simulation Starting", description: "Running backend simulator..." });

        let accesses: Access[] = [];
        try {
            let traceText = '';
            if (traceSelection === 'file' && traceFile) {
                traceText = await traceFile.text();
                // Parse uploaded trace to Access[] for animation
                accesses = parseTraceFile(traceText);
            } else {
                // Convert mock accesses to backend trace format
                accesses = mockDataSets[traceSelection];
                traceText = accesses.map(a => `${a.op} 0x${a.addr.toString(16)}`).join('\n');
            }

            // Queue events immediately for UI animation
            const simulator = new CacheSimulator(simData.meta.cache_config);
            eventQueueRef.current = simulator.run(accesses);
            setIsFinished(false);
            setIsPlaying(true);
            toast({ title: "Simulation Playing", description: "Animating memory trace..." });

            const cfg = simData.meta.cache_config;
            const req = {
                policy: (cfg.L1.policy as any) as "FIFO" | "LRU" | "LFU",
                l1_sets: cfg.L1.sets,
                l1_assoc: cfg.L1.ways,
                l2_sets: cfg.L2.sets,
                l2_assoc: cfg.L2.ways,
                block: cfg.L1.block_size,
                trace: traceText,
                // Shared/Registers overrides
                shared_sets: cfg.Shared?.sets,
                shared_assoc: cfg.Shared?.ways,
                shared_block: cfg.Shared?.block_size,
                regs_sets: cfg.Registers?.sets,
                regs_assoc: cfg.Registers?.ways,
                regs_block: cfg.Registers?.block_size,
            } as any;

            const resp = await runSimulation(req);

            // Update stats from backend JSON; keep visual grid as initialized
            if (resp.json) {
                setSimData(produce(draft => {
                    draft.stats.L1.hits = resp.json!.l1.hits;
                    draft.stats.L1.misses = resp.json!.l1.misses;
                    draft.stats.L2.hits = resp.json!.l2.hits;
                    draft.stats.L2.misses = resp.json!.l2.misses;
                    draft.stats.L1.evictions = resp.json!.evictions.l1;
                    draft.stats.L2.evictions = resp.json!.evictions.l2;
                    draft.stats.Global.accesses = resp.json!.global_accesses;
                    draft.stats.AMAT = resp.json!.amat_cycles;
                    // Map optional Shared/Registers if present
                    if (resp.json!.shared) {
                        draft.stats.Shared = {
                            hits: resp.json!.shared.hits,
                            misses: resp.json!.shared.misses,
                            evictions: resp.json!.shared.evictions ?? 0,
                        };
                    }
                    if (resp.json!.registers) {
                        draft.stats.Registers = {
                            hits: resp.json!.registers.hits,
                            misses: resp.json!.registers.misses,
                            evictions: resp.json!.registers.evictions ?? 0,
                        };
                    }
                    // Map layer layouts if provided
                    if (resp.json!.layers?.shared) {
                        draft.layers.Shared = resp.json!.layers!.shared.map(set => ({
                            set: set.set,
                            blocks: set.blocks.map(b => ({ tag: b.tag || null, valid: b.valid, dirty: b.dirty, lastUsed: b.lastUsed, freq: b.freq, status: 'idle', wasHit: false }))
                        }));
                        // derive config for Shared
                        const ways = resp.json!.layers!.shared[0]?.blocks.length || 0;
                        const sets = resp.json!.layers!.shared.length;
                        draft.meta.cache_config.Shared = { sets, ways, block_size: draft.meta.cache_config.L1.block_size, policy: draft.meta.cache_config.L1.policy } as any;
                    }
                    if (resp.json!.layers?.registers) {
                        draft.layers.Registers = resp.json!.layers!.registers.map(set => ({
                            set: set.set,
                            blocks: set.blocks.map(b => ({ tag: b.tag || null, valid: b.valid, dirty: b.dirty, lastUsed: b.lastUsed, freq: b.freq, status: 'idle', wasHit: false }))
                        }));
                        const waysR = resp.json!.layers!.registers[0]?.blocks.length || 0;
                        const setsR = resp.json!.layers!.registers.length;
                        draft.meta.cache_config.Registers = { sets: setsR, ways: waysR, block_size: draft.meta.cache_config.L1.block_size, policy: draft.meta.cache_config.L1.policy } as any;
                    }
                }));

                const l1Total = resp.json.l1.hits + resp.json.l1.misses;
                const l2Total = resp.json.l2.hits + resp.json.l2.misses;
                setStatsHistory([{ step: 1, l1HitRate: l1Total ? (resp.json.l1.hits / l1Total) * 100 : 0, l2HitRate: l2Total ? (resp.json.l2.hits / l2Total) * 100 : 0 }]);
            }

            setIsSimulating(false);
            // Do not mark finished here; let the play loop finish naturally
            if (resp.stderr) {
                toast({ title: "Backend Completed", description: resp.stderr });
            } else {
                toast({ title: "Backend Completed" });
            }

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({ variant: "destructive", title: "Simulation Error", description: errorMessage });
            setIsSimulating(false);
            // Keep playing if we already queued events; do not force pause here
        }
    };

    const handleRun = () => {
        if (isFinished) { // Replay
            handleReset(false, simData.meta.cache_config as { L1: CacheConfig; L2: CacheConfig; });
             setTimeout(() => {
                const simulator = new CacheSimulator(simData.meta.cache_config);
                let accesses: Access[] = [];
                if (traceSelection === 'file' && traceFile) {
                     traceFile.text().then(fileContent => {
                        accesses = parseTraceFile(fileContent);
                        eventQueueRef.current = simulator.run(accesses);
                        setIsFinished(false);
                        setIsPlaying(true);
                        toast({ title: "Replaying Simulation" });
                    });
                } else {
                    accesses = mockDataSets[traceSelection];
                    eventQueueRef.current = simulator.run(accesses);
                    setIsFinished(false);
                    setIsPlaying(true);
                    toast({ title: "Replaying Simulation" });
                }
            }, 50);
        } else if (!isPlaying) { // Play or Resume
            if (eventQueueRef.current.length > 0) { // Resume
                 toast({ title: "Simulation Resumed" });
                 setIsPlaying(true);
            } else { // Start new
                startSimulation();
            }
        }
    };
    
    const handlePause = () => {
        toast({ title: "Simulation Paused" });
        setIsPlaying(false);
    };

    const handleStep = () => {
        if (!isPlaying && !isFinished) {
             if (eventQueueRef.current.length > 0) {
                runFromQueue();
            } else if (allEvents.length === 0) {
                startSimulation(); 
            }
        }
    };
    
    const handleConfigChange = (newConfig: Partial<{ [key: string]: CacheConfig }>) => {
        setSimData(produce(draft => {
            if (newConfig.L1) {
                draft.meta.cache_config.L1 = { ...draft.meta.cache_config.L1, ...newConfig.L1 };
            }
            if (newConfig.L2) {
                draft.meta.cache_config.L2 = { ...draft.meta.cache_config.L2, ...newConfig.L2 };
            }
            if (newConfig.Shared) {
                draft.meta.cache_config.Shared = { ...draft.meta.cache_config.Shared, ...newConfig.Shared } as any;
            }
            if (newConfig.Registers) {
                draft.meta.cache_config.Registers = { ...draft.meta.cache_config.Registers, ...newConfig.Registers } as any;
            }
        }));
    };

    const handleTraceFileChange = (file: File | null) => {
        setTraceFile(file);
    };
    
    const handleTraceSelectionChange = (selection: string) => {
        setTraceSelection(selection);
    }
    
    const currentEvent = allEvents[currentStep - 1] || null;

    return (
        <div className="flex min-h-screen w-full flex-col">
            <DashboardHeader />
            <main className="flex-1 p-4 md:p-8">
                <div className="grid animate-in fade-in duration-500 gap-6 lg:grid-cols-3 xl:grid-cols-4">
                    <div className="space-y-6 lg:col-span-1 xl:col-span-1">
                         <ConfigPanel 
                            config={simData.meta.cache_config} 
                            onConfigChange={handleConfigChange}
                            onTraceFileChange={handleTraceFileChange}
                            onTraceSelectionChange={handleTraceSelectionChange}
                            isSimulating={isSimulating || isPlaying}
                            traceSelection={traceSelection}
                         />
                         <MemoryTracePanel events={allEvents} currentStep={currentStep} />
                    </div>
                    <div className="space-y-6 lg:col-span-2 xl:col-span-3">
                        <ControlPanel
                            onRun={handleRun}
                            onPause={handlePause}
                            onReset={() => handleReset(true, { L1: simData.meta.cache_config.L1, L2: simData.meta.cache_config.L2 })}
                            onStep={handleStep}
                            onSpeedChange={setSpeed}
                            isPlaying={isPlaying}
                            isFinished={isFinished}
                            speed={speed}
                            traceFileSelected={traceSelection !== 'file' || !!traceFile}
                        />
                        <div className="grid gap-6 md:grid-cols-3">
                           <StatsPanel stats={simData.stats} className="md:col-span-1" />
                           <ChartsPanel stats={simData.stats} history={statsHistory} className="md:col-span-2" />
                        </div>
                        <CacheLayout layers={simData.layers} config={simData.meta.cache_config} />
                         <EventLogger events={allEvents} currentStep={currentStep} config={simData.meta.cache_config} />
                    </div>
                </div>
            </main>
        </div>
    );
}

    