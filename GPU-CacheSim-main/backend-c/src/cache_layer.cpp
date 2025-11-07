#include "cache_layer.hpp"
#include "policies.hpp"
#include "gpu_memory_system.hpp"
#include <iostream>
#include <fstream>
#include <iomanip>
#include <sstream>

static void zero_stats(Stats *s) {
    s->l1Hits = s->l1Misses = 0;
    s->l2Hits = s->l2Misses = 0;
    s->globalAccesses = 0;
    s->l1Evictions = s->l2Evictions = 0;
    s->l1DirtyEvictions = s->l2DirtyEvictions = 0;
    s->sharedHits = s->sharedMisses = 0;
    s->sharedEvictions = s->sharedDirtyEvictions = 0;
    s->regsHits = s->regsMisses = 0;
    s->regsEvictions = s->regsDirtyEvictions = 0;
}

void init_cache(Cache *cache, uint32_t sets, uint32_t assoc, uint32_t blockSize, ReplacementPolicy policy) {
    cache->numSets = sets;
    cache->associativity = assoc;
    cache->blockSize = blockSize;
    cache->policy = policy;
    cache->sets = new CacheSet[sets];
    for (uint32_t i = 0; i < sets; ++i) {
        cache->sets[i].lines = new CacheLine[assoc];
        for (uint32_t j = 0; j < assoc; ++j) {
            cache->sets[i].lines[j].tag = 0;
            cache->sets[i].lines[j].valid = false;
            cache->sets[i].lines[j].dirty = false;
            cache->sets[i].lines[j].freq = 0;
            cache->sets[i].lines[j].lastUsedTick = 0;
        }
    }
}

void free_cache(Cache *cache) {
    if (!cache->sets) return;
    for (uint32_t s = 0; s < cache->numSets; ++s) delete[] cache->sets[s].lines;
    delete[] cache->sets;
    cache->sets = nullptr;
}

void init_hierarchy(CacheHierarchy *h,
        uint32_t l1Sets, uint32_t l1Assoc,
        uint32_t l2Sets, uint32_t l2Assoc,
        uint32_t blockSize, ReplacementPolicy policy) {
    init_cache(&h->l1, l1Sets, l1Assoc, blockSize, policy);
    init_cache(&h->l2, l2Sets, l2Assoc, blockSize, policy);
    // Initialize shared/regs with defaults derived from gpu_memory_system
    uint32_t sharedSets = compute_sets(SHARED_SIZE_BYTES, SHARED_ASSOCIATIVITY, SHARED_BLOCK_SIZE_BYTES);
    if (sharedSets == 0) sharedSets = 4;
    init_cache(&h->shared, sharedSets, SHARED_ASSOCIATIVITY, SHARED_BLOCK_SIZE_BYTES, policy);
    uint32_t regsSets = compute_sets(REGISTER_FILE_SIZE_BYTES, REGISTER_ASSOCIATIVITY, REGISTER_BLOCK_SIZE_BYTES);
    if (regsSets == 0) regsSets = 4;
    init_cache(&h->regs, regsSets, REGISTER_ASSOCIATIVITY, REGISTER_BLOCK_SIZE_BYTES, policy);
    zero_stats(&h->stats);
    h->tick = 1;
}

void free_hierarchy(CacheHierarchy *h) {
    free_cache(&h->l1);
    free_cache(&h->l2);
    free_cache(&h->shared);
    free_cache(&h->regs);
}

void decode_address(uint64_t address, const Cache *cache, uint64_t *tagOut, uint32_t *setOut) {
    uint32_t idxMask = cache->numSets - 1;
    uint32_t set = (uint32_t)((address / cache->blockSize) & idxMask);
    uint64_t tag = address / cache->blockSize;
    *tagOut = tag;
    *setOut = set;
}

void on_cache_hit(CacheLine *line, ReplacementPolicy policy, uint64_t tick) {
    line->lastUsedTick = tick;
    line->freq++;
}

void on_cache_fill(CacheLine *line, uint64_t tag, bool isWrite, ReplacementPolicy policy, uint64_t tick) {
    line->tag = tag;
    line->valid = true;
    line->dirty = isWrite;
    line->freq = 1;
    line->lastUsedTick = tick;
}

void print_cache(const Cache *cache) {
    std::cout << "Cache sets=" << cache->numSets << " assoc=" << cache->associativity << " block=" << cache->blockSize << std::endl;
}

static int find_line_in_set(const CacheSet *set, uint32_t assoc, uint64_t tag);
static int select_victim_line(CacheSet *set, uint32_t assoc, ReplacementPolicy policy);

static int cache_access(Cache *cache, uint64_t tag, uint32_t setIdx, bool isWrite, uint64_t tick, uint64_t *evictionCount, uint64_t *dirtyEvictionCount) {
    CacheSet *set = &cache->sets[setIdx];
    int idx = find_line_in_set(set, cache->associativity, tag);
    if (idx >= 0) {
        on_cache_hit(&set->lines[idx], cache->policy, tick);
        if (isWrite) set->lines[idx].dirty = true;
        return 1; // hit
    }
    // miss: find victim
    int victim = select_victim_line(set, cache->associativity, cache->policy);
    if (set->lines[victim].valid) {
        (*evictionCount)++;
        if (set->lines[victim].dirty) {
            (*dirtyEvictionCount)++;
        }
    }
    on_cache_fill(&set->lines[victim], tag, isWrite, cache->policy, tick);
    return 0; // miss
}

bool access_hierarchy(CacheHierarchy *h, bool isWrite, uint64_t address, int space) {
    uint64_t tagR; uint32_t setR;
    decode_address(address, &h->regs, &tagR, &setR);
    uint64_t tagS; uint32_t setS;
    decode_address(address, &h->shared, &tagS, &setS);
    uint64_t tag1; uint32_t set1;
    decode_address(address, &h->l1, &tag1, &set1);
    uint64_t tag2; uint32_t set2;
    decode_address(address, &h->l2, &tag2, &set2);

    bool anyHit = false;

    if (space == 2) { // registers-tagged access: only interact with regs
        int r = cache_access(&h->regs, tagR, setR, isWrite, h->tick++, &h->stats.regsEvictions, &h->stats.regsDirtyEvictions);
        if (r) { h->stats.regsHits++; return true; }
        h->stats.regsMisses++;
        return false; // treat as isolated register file access
    }

    if (space == 1) { // shared-tagged: prefer shared, then hierarchy
        int s = cache_access(&h->shared, tagS, setS, false, h->tick++, &h->stats.sharedEvictions, &h->stats.sharedDirtyEvictions);
        if (s) { h->stats.sharedHits++; return true; }
        h->stats.sharedMisses++;
        // L1 and below as before
        int l1 = cache_access(&h->l1, tag1, set1, isWrite, h->tick++, &h->stats.l1Evictions, &h->stats.l1DirtyEvictions);
        if (l1) {
            h->stats.l1Hits++; anyHit = true;
            // optionally fill shared on L1 hit to model locality
            cache_access(&h->shared, tagS, setS, false, h->tick++, &h->stats.sharedEvictions, &h->stats.sharedDirtyEvictions);
        } else {
            h->stats.l1Misses++;
            int l2 = cache_access(&h->l2, tag2, set2, false, h->tick++, &h->stats.l2Evictions, &h->stats.l2DirtyEvictions);
            if (l2) {
                h->stats.l2Hits++;
                // fill L1 after L2 hit
                cache_access(&h->l1, tag1, set1, isWrite, h->tick++, &h->stats.l1Evictions, &h->stats.l1DirtyEvictions);
                // also fill shared
                cache_access(&h->shared, tagS, setS, false, h->tick++, &h->stats.sharedEvictions, &h->stats.sharedDirtyEvictions);
            } else {
                h->stats.l2Misses++;
                h->stats.globalAccesses++;
                // bring from global into L2 -> L1 -> shared
                cache_access(&h->l2, tag2, set2, false, h->tick++, &h->stats.l2Evictions, &h->stats.l2DirtyEvictions);
                cache_access(&h->l1, tag1, set1, isWrite, h->tick++, &h->stats.l1Evictions, &h->stats.l1DirtyEvictions);
                cache_access(&h->shared, tagS, setS, false, h->tick++, &h->stats.sharedEvictions, &h->stats.sharedDirtyEvictions);
            }
        }
        return anyHit;
    }

    // Default pipeline: Registers -> Shared -> L1 -> L2 -> Global
    int r = cache_access(&h->regs, tagR, setR, isWrite, h->tick++, &h->stats.regsEvictions, &h->stats.regsDirtyEvictions);
    if (r) {
        h->stats.regsHits++; anyHit = true; return anyHit; // early return on fastest level hit
    } else {
        h->stats.regsMisses++;
    }

    int s = cache_access(&h->shared, tagS, setS, false, h->tick++, &h->stats.sharedEvictions, &h->stats.sharedDirtyEvictions);
    if (s) {
        h->stats.sharedHits++;
        // fill registers after shared hit for improved locality
        cache_access(&h->regs, tagR, setR, isWrite, h->tick++, &h->stats.regsEvictions, &h->stats.regsDirtyEvictions);
        anyHit = true; return anyHit;
    } else {
        h->stats.sharedMisses++;
    }

    int l1 = cache_access(&h->l1, tag1, set1, isWrite, h->tick++, &h->stats.l1Evictions, &h->stats.l1DirtyEvictions);
    if (l1) {
        h->stats.l1Hits++; anyHit = true;
    } else {
        h->stats.l1Misses++;
        int l2 = cache_access(&h->l2, tag2, set2, false, h->tick++, &h->stats.l2Evictions, &h->stats.l2DirtyEvictions);
        if (l2) {
            h->stats.l2Hits++;
            // fill L1 after L2 hit
            cache_access(&h->l1, tag1, set1, isWrite, h->tick++, &h->stats.l1Evictions, &h->stats.l1DirtyEvictions);
        } else {
            h->stats.l2Misses++;
            h->stats.globalAccesses++;
            // bring from global into L2 then L1
            cache_access(&h->l2, tag2, set2, false, h->tick++, &h->stats.l2Evictions, &h->stats.l2DirtyEvictions);
            cache_access(&h->l1, tag1, set1, isWrite, h->tick++, &h->stats.l1Evictions, &h->stats.l1DirtyEvictions);
        }
    }
    return anyHit;
}

static void write_cache_layer_json(std::ofstream &f, const Cache &cache) {
    f << "[\n";
    for (uint32_t s = 0; s < cache.numSets; ++s) {
        f << "  { \"set\": " << s << ", \"blocks\": [";
        for (uint32_t w = 0; w < cache.associativity; ++w) {
            const CacheLine &line = cache.sets[s].lines[w];
            f << "{\"tag\": " << line.tag
              << ", \"valid\": " << (line.valid ? "true" : "false")
              << ", \"dirty\": " << (line.dirty ? "true" : "false")
              << ", \"lastUsed\": " << line.lastUsedTick
              << ", \"freq\": " << line.freq
              << ", \"status\": \"" << (line.valid ? "hit" : "idle") << "\"}";
            if (w + 1 < cache.associativity) f << ", ";
        }
        f << "] }";
        if (s + 1 < cache.numSets) f << ",\n";
    }
    f << "\n]";
}

int write_full_json(const CacheHierarchy *h, const char *path) {
    std::ofstream f(path);
    if (!f.is_open()) return -1;
    const Stats *s = &h->stats;
    f << "{\n";
    // Stats
    f << "  \"registers\": { \"hits\": " << s->regsHits << ", \"misses\": " << s->regsMisses << ", \"evictions\": " << s->regsEvictions << " },\n";
    f << "  \"shared\": { \"hits\": " << s->sharedHits << ", \"misses\": " << s->sharedMisses << ", \"evictions\": " << s->sharedEvictions << " },\n";
    f << "  \"l1\": { \"hits\": " << s->l1Hits << ", \"misses\": " << s->l1Misses << " },\n";
    f << "  \"l2\": { \"hits\": " << s->l2Hits << ", \"misses\": " << s->l2Misses << " },\n";
    f << "  \"global_accesses\": " << s->globalAccesses << ",\n";
    f << "  \"evictions\": { \"l1\": " << s->l1Evictions << ", \"l2\": " << s->l2Evictions << " },\n";
    f << "  \"amat_cycles\": " << std::fixed << std::setprecision(1) << s->amatCycles << ",\n";
    // Layers
    f << "  \"layers\": {\n";
    f << "    \"registers\": ";
    write_cache_layer_json(f, h->regs);
    f << ",\n";
    f << "    \"shared\": ";
    write_cache_layer_json(f, h->shared);
    f << "\n  }\n";
    f << "}\n";
    f.close();
    return 0;
}


