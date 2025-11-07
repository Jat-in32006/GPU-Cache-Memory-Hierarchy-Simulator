#ifndef PRIORITY_QUEUE_HPP
#define PRIORITY_QUEUE_HPP

#include <cstdint>
#include <vector>

typedef struct {
	int key;        // arbitrary key (e.g., cache line index)
	uint32_t prio;  // priority (e.g., frequency)
} PQItem;

typedef struct {
	std::vector<PQItem> data;
	int size;
	int capacity;
} MinHeap;

void pq_init(MinHeap *h, int capacity);
void pq_free(MinHeap *h);
bool pq_push(MinHeap *h, PQItem item);
bool pq_pop(MinHeap *h, PQItem *out);
bool pq_peek(const MinHeap *h, PQItem *out);

#endif // PRIORITY_QUEUE_HPP


