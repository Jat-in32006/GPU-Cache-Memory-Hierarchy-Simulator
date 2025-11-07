#ifndef POLICIES_HPP
#define POLICIES_HPP

#include <stdint.h>
#include <stdbool.h>
#include "cache_layer.hpp"

// Compute set index and tag given address and cache params
void decode_address(uint64_t address, const Cache *cache, uint64_t *outTag, uint32_t *outSetIdx);

// Find line index for tag in set; returns -1 if not found
int find_line_in_set(const CacheSet *set, uint32_t assoc, uint64_t tag);

// Select victim line index according to policy
int select_victim_line(CacheSet *set, uint32_t assoc, ReplacementPolicy policy);

// Update metadata after hit or fill
void on_cache_hit(CacheLine *line, ReplacementPolicy policy, uint64_t tick);
void on_cache_fill(CacheLine *line, uint64_t tag, bool dirty, ReplacementPolicy policy, uint64_t tick);

#endif // POLICIES_HPP



