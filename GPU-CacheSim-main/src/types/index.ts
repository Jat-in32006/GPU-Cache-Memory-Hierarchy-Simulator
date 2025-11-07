

export type BlockStatus = "idle" | "hit" | "miss" | "evict" | "insert";

export interface CacheBlock {
  tag: string | null;
  valid: boolean;
  dirty: boolean;
  lastUsed: number; // For LRU/FIFO
  freq: number;     // For LFU
  status?: BlockStatus;
  wasHit?: boolean; // For FIFO-Reinsertion
}

export interface CacheSet {
  set: number;
  blocks: CacheBlock[];
}

export interface CacheLayerData {
  [key:string]: CacheSet[];
}

export interface LayerStats { hits: number; misses: number; evictions: number; }

export interface SimStats {
  L1: LayerStats;
  L2: LayerStats;
  Shared?: LayerStats;
  Registers?: LayerStats;
  Global: { accesses: number };
  AMAT?: number; // Average Memory Access Time in cycles
}

export interface StatsHistory {
  step: number;
  l1HitRate: number;
  l2HitRate: number;
}

export interface CacheConfig {
  sets: number;
  ways: number;
  block_size: number;
  policy: string;
}

export interface SimData {
  meta: {
    sim_time_ms: number;
    trace_file: string;
    cache_config: {
      [key: string]: CacheConfig;
    };
  };
  stats: SimStats;
  layers: CacheLayerData;
}

// Corresponds to the C `TraceEntry` struct
export interface Access {
    op: 'R' | 'W';
    addr: number;
}

export interface SimEvent extends Access {
  layer: "L1" | "L2" | "Shared" | "Registers" | "Global";
  hit: boolean;
  evicted?: boolean;
  explanation?: string;
  effects: Array<{
    layer: "L1" | "L2" | "Shared" | "Registers";
    set: number;
    way: number;
    action: "insert" | "update" | "evict";
    block: CacheBlock;
  }>;
}
