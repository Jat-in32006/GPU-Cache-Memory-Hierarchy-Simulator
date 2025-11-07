#include "priority_queue.hpp"
#include <vector>
#include <algorithm>

static void swap(PQItem *a, PQItem *b){ PQItem t = *a; *a = *b; *b = t; }

void pq_init(MinHeap *h, int capacity) {
	h->capacity = capacity > 0 ? capacity : 16;
	h->data.reserve(h->capacity);
	h->size = 0;
}

void pq_free(MinHeap *h) {
	h->data.clear();
	h->size = h->capacity = 0;
}

static void bubble_up(MinHeap *h, int i){
	while (i > 0){
		int p = (i - 1) / 2;
		if (h->data[p].prio <= h->data[i].prio) break;
		swap(&h->data[p], &h->data[i]);
		i = p;
	}
}

static void bubble_down(MinHeap *h, int i){
	for(;;){
		int l = 2*i + 1, r = l + 1, m = i;
		if (l < h->size && h->data[l].prio < h->data[m].prio) m = l;
		if (r < h->size && h->data[r].prio < h->data[m].prio) m = r;
		if (m == i) break;
		swap(&h->data[i], &h->data[m]);
		i = m;
	}
}

bool pq_push(MinHeap *h, PQItem item){
	if (h->size == h->capacity){
		h->capacity *= 2;
        h->data.reserve(h->capacity);
	}
	h->data.push_back(item);
	bubble_up(h, h->size);
	h->size++;
	return true;
}

bool pq_pop(MinHeap *h, PQItem *out){
	if (h->size == 0) return false;
	if (out) *out = h->data[0];
	h->size--;
	h->data[0] = h->data[h->size];
    h->data.pop_back();
	bubble_down(h, 0);
	return true;
}

bool pq_peek(const MinHeap *h, PQItem *out){
	if (h->size == 0) return false;
	if (out) *out = h->data[0];
	return true;
}


