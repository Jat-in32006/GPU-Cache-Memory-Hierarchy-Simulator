#include "policies.hpp"
#include <cstddef>

void decode_address(uint64_t address, const Cache *cache, uint64_t *outTag, uint32_t *outSetIdx) {
	uint32_t blockOffsetBits = 0;
	uint32_t bs = cache->blockSize;
	while ((1u << blockOffsetBits) < bs) blockOffsetBits++;
	uint32_t setBits = 0;
	uint32_t sets = cache->numSets;
	while ((1u << setBits) < sets) setBits++;
	uint64_t setMask = ((uint64_t)sets - 1ULL);
	uint32_t setIdx = (uint32_t)((address >> blockOffsetBits) & setMask);
	uint64_t tag = address >> (blockOffsetBits + setBits);
	if (outTag) *outTag = tag;
	if (outSetIdx) *outSetIdx = setIdx;
}

int find_line_in_set(const CacheSet *set, uint32_t assoc, uint64_t tag) {
	for (uint32_t i = 0; i < assoc; ++i) {
		if (set->lines[i].valid && set->lines[i].tag == tag) return (int)i;
	}
	return -1;
}

int select_victim_line(CacheSet *set, uint32_t assoc, ReplacementPolicy policy) {
	int victim = -1;
	if (policy == POLICY_FIFO || policy == POLICY_LRU) {
		// use smallest lastUsedTick as victim
		uint64_t bestTick = (uint64_t)-1;
		for (uint32_t i = 0; i < assoc; ++i) {
			if (!set->lines[i].valid) return (int)i;
			if (set->lines[i].lastUsedTick < bestTick) {
				bestTick = set->lines[i].lastUsedTick;
				victim = (int)i;
			}
		}
		return victim < 0 ? 0 : victim;
	}
	// LFU: pick lowest freq; break ties with LRU
	uint32_t bestFreq = (uint32_t)-1;
	uint64_t bestTick = (uint64_t)-1;
	for (uint32_t i = 0; i < assoc; ++i) {
		if (!set->lines[i].valid) return (int)i;
		if (set->lines[i].freq < bestFreq || (set->lines[i].freq == bestFreq && set->lines[i].lastUsedTick < bestTick)) {
			bestFreq = set->lines[i].freq;
			bestTick = set->lines[i].lastUsedTick;
			victim = (int)i;
		}
	}
	return victim < 0 ? 0 : victim;
}

void on_cache_hit(CacheLine *line, ReplacementPolicy policy, uint64_t tick) {
	line->lastUsedTick = tick;
	if (policy == POLICY_LFU) {
		if (line->freq < 0xFFFFFFFEu) line->freq++;
	}
}

void on_cache_fill(CacheLine *line, uint64_t tag, bool dirty, ReplacementPolicy policy, uint64_t tick) {
	line->tag = tag;
	line->valid = true;
	line->dirty = dirty;
	line->lastUsedTick = tick;
	line->freq = 1;
	(void)policy; // policy currently does not affect fill behavior
}


