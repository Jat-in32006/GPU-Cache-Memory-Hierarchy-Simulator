#include "hash_table.hpp"
#include <vector>

static uint64_t mix64(uint64_t x) {
	x ^= x >> 33;
	x *= 0xff51afd7ed558ccdULL;
	x ^= x >> 33;
	x *= 0xc4ceb9fe1a85ec53ULL;
	x ^= x >> 33;
	return x;
}

void ht_init(HashTable *ht, uint32_t capacity) {
	uint32_t cap = 1;
	while (cap < capacity) cap <<= 1;
	ht->capacity = cap;
	ht->size = 0;
	ht->entries.resize(ht->capacity);
	for (uint32_t i = 0; i < ht->capacity; ++i) {
		ht->entries[i].occupied = false;
	}
}

void ht_free(HashTable *ht) {
	ht->entries.clear();
	ht->capacity = ht->size = 0;
}

bool ht_get(HashTable *ht, uint64_t key, uint32_t *out) {
	uint64_t h = mix64(key);
	uint32_t mask = ht->capacity - 1;
	for (uint32_t i = 0; i < ht->capacity; ++i) {
		uint32_t idx = (uint32_t)((h + i) & mask);
		if (!ht->entries[idx].occupied) return false;
		if (ht->entries[idx].key == key) {
			if (out) *out = ht->entries[idx].value;
			return true;
		}
	}
	return false;
}

void ht_put(HashTable *ht, uint64_t key, uint32_t value) {
	uint64_t h = mix64(key);
	uint32_t mask = ht->capacity - 1;
	for (uint32_t i = 0; i < ht->capacity; ++i) {
		uint32_t idx = (uint32_t)((h + i) & mask);
		if (!ht->entries[idx].occupied || ht->entries[idx].key == key) {
			if (!ht->entries[idx].occupied) {
                ht->size++;
            }
            ht->entries[idx].occupied = true;
			ht->entries[idx].key = key;
			ht->entries[idx].value = value;
			return;
		}
	}
	// no resize for simplicity
}


