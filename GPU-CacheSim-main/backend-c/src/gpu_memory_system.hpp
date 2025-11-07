#ifndef GPU_MEMORY_SYSTEM_HPP
#define GPU_MEMORY_SYSTEM_HPP

#include <stdint.h>
#include "cache_layer.hpp"

// Architecture-style knobs (aligns with documentation presets)
#define L1_CACHE_SIZE_BYTES   (64u * 1024u)
#define L1_ASSOCIATIVITY      4u
#define L1_BLOCK_SIZE_BYTES   64u
#define L1_LATENCY_CYCLES     4.0

#define L2_CACHE_SIZE_BYTES   (6u * 1024u * 1024u)
#define L2_ASSOCIATIVITY      16u
#define L2_BLOCK_SIZE_BYTES   64u
#define L2_LATENCY_CYCLES     12.0

// Additional layers
#define SHARED_SIZE_BYTES         (64u * 1024u)
#define SHARED_ASSOCIATIVITY      8u
#define SHARED_BLOCK_SIZE_BYTES   64u
#define SHARED_LATENCY_CYCLES     2.0

#define REGISTER_FILE_SIZE_BYTES      (4u * 1024u)
#define REGISTER_ASSOCIATIVITY        16u
#define REGISTER_BLOCK_SIZE_BYTES     64u
#define REGISTER_LATENCY_CYCLES       1.0

#define GLOBAL_LATENCY_CYCLES 300.0

// Compute number of sets from size/assoc/line
static inline uint32_t compute_sets(uint32_t sizeBytes, uint32_t assoc, uint32_t line){
    return (sizeBytes / (assoc * line));
}

// Initialize hierarchy based on the above defines
void init_default_hierarchy(CacheHierarchy *h, ReplacementPolicy policy);

// Approximate AMAT for a two-level cache
double compute_amat(const Stats *s);

#endif // GPU_MEMORY_SYSTEM_HPP


