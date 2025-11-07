#ifndef HASH_TABLE_HPP
#define HASH_TABLE_HPP

#include <cstdint>
#include <vector>

typedef struct {
	uint64_t key;
	uint32_t value;
	bool occupied;
} HashEntry;

typedef struct {
	std::vector<HashEntry> entries;
	uint32_t capacity;
	uint32_t size;
} HashTable;

void ht_init(HashTable *ht, uint32_t capacity);
void ht_free(HashTable *ht);
bool ht_get(HashTable *ht, uint64_t key, uint32_t *out);
void ht_put(HashTable *ht, uint64_t key, uint32_t value);

#endif // HASH_TABLE_HPP



