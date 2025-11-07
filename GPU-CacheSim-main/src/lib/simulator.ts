
import type { CacheConfig, Access, SimEvent, CacheBlock, BlockStatus } from '@/types';

// Represents a single cache block, modeling the C `CacheBlock` struct
class Block implements CacheBlock {
    tag: string | null = null;
    valid = false;
    dirty = false;
    lastUsed = 0; // Timestamp for LRU/FIFO
    freq = 0;     // Access frequency for LFU
    status: BlockStatus = 'idle';
    wasHit = false; // For FIFO-Reinsertion

    constructor() {}
}

// Represents a single cache set, modeling the C `CacheSet` struct
class Set {
    blocks: Block[];
    constructor(ways: number) {
        this.blocks = Array.from({ length: ways }, () => new Block());
    }
}

// Represents a single cache level (L1 or L2), modeling the C `CacheLayer` struct
class CacheLevel {
    name: 'L1' | 'L2' | 'Shared' | 'Registers';
    sets: Set[];
    config: CacheConfig;
    ways: number;
    numSets: number;
    blockSize: number;
    policy: string;

    setIndexBits: number;
    tagBits: number;
    blockOffsetBits: number;

    constructor(name: 'L1' | 'L2' | 'Shared' | 'Registers', config: CacheConfig) {
        this.name = name;
        this.config = config;
        
        const isPowerOfTwo = (n: number) => n > 0 && (n & (n - 1)) === 0;
        if (!isPowerOfTwo(config.sets) || !isPowerOfTwo(config.block_size)) {
            throw new Error(`Cache ${name} 'sets' and 'block_size' must be powers of two.`);
        }
        if (config.ways <= 0) {
            throw new Error(`Cache ${name} 'ways' must be a positive number.`);
        }

        this.ways = config.ways;
        this.numSets = config.sets;
        this.blockSize = config.block_size;
        this.policy = config.policy;
        this.sets = Array.from({ length: this.numSets }, () => new Set(this.ways));
        
        // Bit manipulation setup
        this.blockOffsetBits = Math.log2(this.blockSize);
        this.setIndexBits = Math.log2(this.numSets);
        // Assuming a 64-bit address space for tag calculation
        this.tagBits = 64 - this.blockOffsetBits - this.setIndexBits;
    }

    // Parses address using bitwise operations, mimicking C logic
    parseAddress(addr: number): { tag: string, setIndex: number } {
        const setIndexMask = this.numSets - 1;
        const setIndex = (addr >> this.blockOffsetBits) & setIndexMask;
        const tag = (addr >> (this.blockOffsetBits + this.setIndexBits));
        return { tag: `0x${tag.toString(16)}`, setIndex };
    }
    
    // Reassembles an address from its parts for write-backs
    reassembleAddress(tag: string, setIndex: number): number {
        const tagNum = parseInt(tag.replace('0x', ''), 16);
        const setShift = this.blockOffsetBits;
        const tagShift = this.blockOffsetBits + this.setIndexBits;
        return (tagNum << tagShift) | (setIndex << setShift);
    }

    // Finds a block in the cache (like a hash table lookup)
    findBlock(tag: string, setIndex: number): number { // returns way index or -1
        const set = this.sets[setIndex];
        return set.blocks.findIndex(b => b.valid && b.tag === tag);
    }
    
    // Finds a free way in a set
    findFreeWay(setIndex: number): number {
        const set = this.sets[setIndex];
        return set.blocks.findIndex(b => !b.valid);
    }

    // Finds a victim block to evict based on policy
    // This function models the logic of Deques (LRU) and Priority Queues (LFU)
    findVictim(setIndex: number): number {
        const set = this.sets[setIndex];
        let victimIndex = 0;

        switch (this.policy) {
            case 'LRU': // Least Recently Used
                victimIndex = set.blocks.reduce((vicIdx, block, curIdx, arr) => 
                    block.lastUsed < arr[vicIdx].lastUsed ? curIdx : vicIdx, 0);
                break;
            case 'LFU': // Least Frequently Used
                victimIndex = set.blocks.reduce((vicIdx, block, curIdx, arr) => 
                    block.freq < arr[vicIdx].freq ? curIdx : vicIdx, 0);
                break;
            case 'FIFO': // First-In, First-Out (oldest insertion time)
                victimIndex = set.blocks.reduce((vicIdx, block, curIdx, arr) => 
                    block.lastUsed < arr[vicIdx].lastUsed ? curIdx : vicIdx, 0);
                break;
            case 'FIFO-Reinsertion':
                // Find the oldest block that was NOT a hit.
                let oldestNoHit = -1;
                let oldestTime = Infinity;

                for (let i = 0; i < set.blocks.length; i++) {
                    if (!set.blocks[i].wasHit && set.blocks[i].lastUsed < oldestTime) {
                        oldestTime = set.blocks[i].lastUsed;
                        oldestNoHit = i;
                    }
                }
                
                // If all blocks were hits, evict the oldest one (standard FIFO).
                if (oldestNoHit !== -1) {
                    victimIndex = oldestNoHit;
                } else {
                     victimIndex = set.blocks.reduce((vicIdx, block, curIdx, arr) => 
                        block.lastUsed < arr[vicIdx].lastUsed ? curIdx : vicIdx, 0);
                }
                break;
            default: // Default to LRU
                victimIndex = set.blocks.reduce((vicIdx, block, curIdx, arr) => 
                    block.lastUsed < arr[vicIdx].lastUsed ? curIdx : vicIdx, 0);
                break;
        }
        return victimIndex;
    }

    // Updates metadata for a block that was hit
    updateBlock(setIndex: number, way: number, time: number, isWrite: boolean) {
        const block = this.sets[setIndex].blocks[way];
        block.lastUsed = time; // Update usage time for LRU
        block.freq++; // Increment frequency for LFU
        block.wasHit = true; // Mark as hit for FIFO-Reinsertion
        if (isWrite) {
            block.dirty = true;
        }
    }
    
    // Inserts a new block into a specific way
    insertBlock(setIndex: number, way: number, tag: string, time: number, isWrite: boolean) {
        const block = this.sets[setIndex].blocks[way];

        // For FIFO-Reinsertion, if we are re-inserting a hit block
        if (this.policy === 'FIFO-Reinsertion' && block.wasHit) {
            // It gets a new timestamp, but keeps its hit status temporarily
            // before being replaced.
        } else {
            block.wasHit = false;
        }
        
        block.tag = tag;
        block.valid = true;
        block.dirty = isWrite;
        block.lastUsed = time; // For FIFO/LRU, this is the most recent time
        block.freq = 1; // Initial frequency for LFU
    }

    // Invalidates a block, effectively clearing it
    invalidateBlock(setIndex: number, way: number) {
        this.sets[setIndex].blocks[way] = new Block();
    }
}


export class CacheSimulator {
    l1: CacheLevel;
    l2: CacheLevel;
    shared: CacheLevel;
    regs: CacheLevel;
    time: number = 0;
    events: SimEvent[] = [];

    constructor(config: { [key: string]: CacheConfig }) {
        this.l1 = new CacheLevel('L1', config.L1);
        this.l2 = new CacheLevel('L2', config.L2);
        this.shared = new CacheLevel('Shared', config.Shared);
        this.regs = new CacheLevel('Registers', config.Registers);
    }
    
    run(accesses: Access[]): SimEvent[] {
        this.events = [];
        this.time = 0;
        accesses.forEach(access => this.processAccess(access));
        return this.events;
    }

    private processAccess(access: Access) {
        this.time++;
        const isWrite = access.op === 'W';
        // Check Registers first (fastest)
        const { tag: rTag, setIndex: rSet } = this.regs.parseAddress(access.addr);
        let rWay = this.regs.findBlock(rTag, rSet);
        if (rWay !== -1) {
            // Registers hit
            this.regs.updateBlock(rSet, rWay, this.time, isWrite);
            const event: SimEvent = {
                op: access.op,
                addr: access.addr,
                layer: 'Registers',
                hit: true,
                explanation: `Registers Hit: 0x${access.addr.toString(16)} in Set ${rSet}, Way ${rWay}.`,
                effects: [{ layer: 'Registers', set: rSet, way: rWay, action: 'update', block: this.createBlockSnapshot(this.regs.sets[rSet].blocks[rWay]) }]
            };
            this.events.push(event);
            return;
        }

        // Then Shared
        const { tag: sTag, setIndex: sSet } = this.shared.parseAddress(access.addr);
        let sWay = this.shared.findBlock(sTag, sSet);
        if (sWay !== -1) {
            // Shared hit; optionally fill registers to model locality
            this.shared.updateBlock(sSet, sWay, this.time, false);
            const effects: SimEvent['effects'] = [
                { layer: 'Shared', set: sSet, way: sWay, action: 'update', block: this.createBlockSnapshot(this.shared.sets[sSet].blocks[sWay]) }
            ];
            // Insert into registers (promote)
            this.insertIntoLevel(this.regs, 'Registers', rTag, rSet, isWrite, effects);
            const event: SimEvent = {
                op: access.op,
                addr: access.addr,
                layer: 'Shared',
                hit: true,
                explanation: `Shared Hit: 0x${access.addr.toString(16)} in Set ${sSet}, Way ${sWay}. Promoted to Registers.`,
                effects,
            };
            this.events.push(event);
            return;
        }

        // Fallback to L1/L2 hierarchy
        const { tag: l1Tag, setIndex: l1SetIndex } = this.l1.parseAddress(access.addr);
        let way = this.l1.findBlock(l1Tag, l1SetIndex);
        if (way !== -1) { // L1 Hit
            this.handleL1Hit(access, l1SetIndex, way, isWrite);
        } else { // L1 Miss
            this.handleL1Miss(access, l1Tag, l1SetIndex, isWrite, { sTag, sSet });
        }
    }

    private createBlockSnapshot(block: Block): CacheBlock {
        return {
            tag: block.tag,
            valid: block.valid,
            dirty: block.dirty,
            lastUsed: block.lastUsed,
            freq: block.freq,
            status: 'idle',
            wasHit: block.wasHit,
        };
    }

    private handleL1Hit(access: Access, setIndex: number, way: number, isWrite: boolean) {
        this.l1.updateBlock(setIndex, way, this.time, isWrite);
        
        const event: SimEvent = {
            op: access.op,
            addr: access.addr,
            layer: 'L1',
            hit: true,
            explanation: `L1 Hit: Address 0x${access.addr.toString(16)} found in L1 at Set ${setIndex}, Way ${way}.`,
            effects: [{
                layer: 'L1',
                set: setIndex,
                way: way,
                action: 'update',
                block: this.createBlockSnapshot(this.l1.sets[setIndex].blocks[way]),
            }]
        };
        this.events.push(event);
    }

    private handleL1Miss(access: Access, l1Tag: string, l1SetIndex: number, isWrite: boolean, sharedAddr?: { sTag: string, sSet: number }) {
        const effects: SimEvent['effects'] = [];
        
        // Check L2 for the data
        const { tag: l2Tag, setIndex: l2SetIndex } = this.l2.parseAddress(access.addr);
        let l2Way = this.l2.findBlock(l2Tag, l2SetIndex);

        if (l2Way !== -1) { // L2 Hit
            this.handleL2Hit(access, l2SetIndex, l2Way, effects);
        } else { // L2 Miss
            this.handleL2Miss(access, l2Tag, l2SetIndex, effects);
        }

        // Place block fetched from L2 or Memory into L1 (and optionally Shared)
        let l1VictimWay = this.l1.findFreeWay(l1SetIndex);
        let evicted = false;
        let victimBlock: Block | null = null;
        if (l1VictimWay === -1) { // No free way, must evict
            evicted = true;
            l1VictimWay = this.l1.findVictim(l1SetIndex);
            victimBlock = this.l1.sets[l1SetIndex].blocks[l1VictimWay];

            // For FIFO-Reinsertion, if the victim was a hit, reinsert it
            if (this.l1.policy === 'FIFO-Reinsertion' && victimBlock.wasHit) {
                victimBlock.lastUsed = this.time; // Give it a new timestamp
                victimBlock.wasHit = false; // Reset its hit status
                
                // Find the actual victim (oldest block that wasn't a hit)
                l1VictimWay = this.l1.findVictim(l1SetIndex);
                victimBlock = this.l1.sets[l1SetIndex].blocks[l1VictimWay];
            }


            effects.push({
                layer: 'L1', set: l1SetIndex, way: l1VictimWay, action: 'evict',
                block: this.createBlockSnapshot(victimBlock),
            });

            if (victimBlock.tag && victimBlock.dirty) {
                const victimAddr = this.l1.reassembleAddress(victimBlock.tag, l1SetIndex);
                this.writeToL2(victimAddr, this.time, effects);
            }
        }
        
        this.l1.insertBlock(l1SetIndex, l1VictimWay, l1Tag, this.time, isWrite);
        effects.push({
            layer: 'L1', set: l1SetIndex, way: l1VictimWay, action: 'insert',
            block: this.createBlockSnapshot(this.l1.sets[l1SetIndex].blocks[l1VictimWay]),
        });

        // Also fill Shared on L2 hit or memory fetch to visualize promotion
        if (sharedAddr) {
            this.insertIntoLevel(this.shared, 'Shared', sharedAddr.sTag, sharedAddr.sSet, false, effects);
        }

        let explanation = `L1 Miss: Address 0x${access.addr.toString(16)} not in L1. `;
        if (l2Way !== -1) {
            explanation += `Found in L2 (L2 Hit). `;
        } else {
            explanation += `Not in L2 (L2 Miss). Fetched from main memory. `;
        }
        if (evicted && victimBlock) {
             explanation += `Evicted block with tag ${victimBlock.tag} from L1 Set ${l1SetIndex}, Way ${l1VictimWay} to make space (Policy: ${this.l1.policy}).`;
        } else {
             explanation += `Placed in L1 Set ${l1SetIndex}, Way ${l1VictimWay}.`;
        }

        const event: SimEvent = {
            op: access.op,
            addr: access.addr,
            layer: l2Way !== -1 ? 'L2' : 'Global',
            hit: l2Way !== -1, // An L1 miss is a "hit" for the event if it's found in L2
            evicted,
            explanation,
            effects,
        };
        this.events.push(event);
    }
    
    private handleL2Hit(access: Access, setIndex: number, way: number, effects: SimEvent['effects']) {
        // A read from L1 that hits in L2 does not make the L2 block dirty
        this.l2.updateBlock(setIndex, way, this.time, false); 
         effects.push({
            layer: 'L2', set: setIndex, way: way, action: 'update',
            block: this.createBlockSnapshot(this.l2.sets[setIndex].blocks[way]),
        });
    }

    private handleL2Miss(access: Access, l2Tag: string, l2SetIndex: number, effects: SimEvent['effects']) {
        // Data is fetched from main memory and placed in L2
        let l2VictimWay = this.l2.findFreeWay(l2SetIndex);
        if (l2VictimWay === -1) { // L2 set is full, must evict
            l2VictimWay = this.l2.findVictim(l2SetIndex);
            const victimBlock = this.l2.sets[l2SetIndex].blocks[l2VictimWay];

             // Handle L2 reinsertion policy if it were to be different
            if (this.l2.policy === 'FIFO-Reinsertion' && victimBlock.wasHit) {
                victimBlock.lastUsed = this.time;
                victimBlock.wasHit = false;
                l2VictimWay = this.l2.findVictim(l2SetIndex);
            }
            
            effects.push({
                layer: 'L2', set: l2SetIndex, way: l2VictimWay, action: 'evict',
                block: this.createBlockSnapshot(this.l2.sets[l2SetIndex].blocks[l2VictimWay]),
            });
            // A dirty L2 eviction would write to memory. We simplify here.
        }
        this.l2.insertBlock(l2SetIndex, l2VictimWay, l2Tag, this.time, false);
         effects.push({
            layer: 'L2', set: l2SetIndex, way: l2VictimWay, action: 'insert',
            block: this.createBlockSnapshot(this.l2.sets[l2SetIndex].blocks[l2VictimWay]),
        });
    }

    private writeToL2(addr: number, time: number, effects: SimEvent['effects']) {
        const { tag, setIndex } = this.l2.parseAddress(addr);
        let way = this.l2.findBlock(tag, setIndex);

        if (way !== -1) { // L2 Hit on write-back
            this.l2.updateBlock(setIndex, way, time, true); // This write makes it dirty
            effects.push({
                layer: 'L2', set: setIndex, way: way, action: 'update',
                block: this.createBlockSnapshot(this.l2.sets[setIndex].blocks[way]),
            });
        } else { // L2 Miss on write-back (Write-Allocate policy)
            let victimWay = this.l2.findFreeWay(setIndex);
            if (victimWay === -1) {
                victimWay = this.l2.findVictim(setIndex);

                // Handle L2 reinsertion on write-back miss
                const victimBlock = this.l2.sets[setIndex].blocks[victimWay];
                 if (this.l2.policy === 'FIFO-Reinsertion' && victimBlock.wasHit) {
                    victimBlock.lastUsed = this.time;
                    victimBlock.wasHit = false;
                    victimWay = this.l2.findVictim(setIndex);
                }

                effects.push({
                    layer: 'L2', set: setIndex, way: victimWay, action: 'evict',
                    block: this.createBlockSnapshot(this.l2.sets[setIndex].blocks[victimWay]),
                });
            }
            this.l2.insertBlock(setIndex, victimWay, tag, time, true); // Allocate and mark as dirty
            effects.push({
                layer: 'L2', set: setIndex, way: victimWay, action: 'insert',
                block: this.createBlockSnapshot(this.l2.sets[setIndex].blocks[victimWay]),
            });
        }
    }

    // Generic insert into a cache level with eviction effects
    private insertIntoLevel(level: CacheLevel, layer: 'L1' | 'L2' | 'Shared' | 'Registers', tag: string, setIndex: number, isWrite: boolean, effects: SimEvent['effects']) {
        let victimWay = level.findFreeWay(setIndex);
        if (victimWay === -1) {
            victimWay = level.findVictim(setIndex);
            const victimBlock = level.sets[setIndex].blocks[victimWay];
            effects.push({ layer, set: setIndex, way: victimWay, action: 'evict', block: this.createBlockSnapshot(victimBlock) });
        }
        level.insertBlock(setIndex, victimWay, tag, this.time, isWrite);
        effects.push({ layer, set: setIndex, way: victimWay, action: 'insert', block: this.createBlockSnapshot(level.sets[setIndex].blocks[victimWay]) });
    }
}
