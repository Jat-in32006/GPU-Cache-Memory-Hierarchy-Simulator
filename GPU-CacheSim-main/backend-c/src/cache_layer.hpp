#ifndef CACHE_LAYER_HPP
#define CACHE_LAYER_HPP

#include <stdint.h>
#include <stdbool.h>

typedef enum {
	POLICY_FIFO = 0,
	POLICY_LRU = 1,
	POLICY_LFU = 2
} ReplacementPolicy;

typedef struct {
	uint64_t tag;
	uint64_t lastUsedTick;  // LRU
	uint32_t freq;          // LFU
	bool valid;
	bool dirty;
} CacheLine;

typedef struct {
	CacheLine *lines;
} CacheSet;

typedef struct {
	CacheSet *sets;
	uint32_t numSets;
	uint32_t associativity;
	uint32_t blockSize;
	ReplacementPolicy policy;
} Cache;

typedef struct {
	uint64_t l1Hits;
	uint64_t l1Misses;
	uint64_t l2Hits;
	uint64_t l2Misses;
	uint64_t globalAccesses;
	uint64_t l1Evictions;
	uint64_t l2Evictions;
	uint64_t l1DirtyEvictions;
	uint64_t l2DirtyEvictions;
	// Added layers
	uint64_t sharedHits;
	uint64_t sharedMisses;
	uint64_t sharedEvictions;
	uint64_t sharedDirtyEvictions;
	uint64_t regsHits;
	uint64_t regsMisses;
	uint64_t regsEvictions;
	uint64_t regsDirtyEvictions;
	double amatCycles; // average memory access time (cycles)
} Stats;

typedef struct {
	Cache l1;
	Cache l2;
	Cache shared;
	Cache regs;
	Stats stats;
	uint64_t tick;
} CacheHierarchy;

void init_cache(Cache *cache, uint32_t numSets, uint32_t assoc, uint32_t blockSize, ReplacementPolicy policy);
void free_cache(Cache *cache);

void init_hierarchy(CacheHierarchy *h,
		uint32_t l1Sets, uint32_t l1Assoc,
		uint32_t l2Sets, uint32_t l2Assoc,
		uint32_t blockSize, ReplacementPolicy policy);
void free_hierarchy(CacheHierarchy *h);

void decode_address(uint64_t address, const Cache *cache, uint64_t *tagOut, uint32_t *setOut);

void on_cache_hit(CacheLine *line, ReplacementPolicy policy, uint64_t tick);
void on_cache_fill(CacheLine *line, uint64_t tag, bool isWrite, ReplacementPolicy policy, uint64_t tick);

void print_cache(const Cache *cache);

// returns true if hit in any cache level; updates stats
bool access_hierarchy(CacheHierarchy *h, bool isWrite, uint64_t address, int space);

#endif // CACHE_LAYER_HPP



