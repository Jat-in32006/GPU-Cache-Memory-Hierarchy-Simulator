#include "queue.hpp"
#include <vector>

void queue_init(IntQueue *q, int capacity) {
    q->data.resize(capacity + 1);
	q->head = 0;
	q->tail = 0;
	q->capacity = capacity + 1; // one slot empty to distinguish full vs empty
	q->size = 0;
}

void queue_free(IntQueue *q) {
    q->data.clear();
	q->head = q->tail = q->size = q->capacity = 0;
}

bool queue_is_empty(const IntQueue *q) { return q->head == q->tail; }

bool queue_is_full(const IntQueue *q) { return ((q->tail + 1) % q->capacity) == q->head; }

bool queue_push(IntQueue *q, int v) {
	if (queue_is_full(q)) return false;
	q->data[q->tail] = v;
	q->tail = (q->tail + 1) % q->capacity;
	q->size++;
	return true;
}

bool queue_pop(IntQueue *q, int *out) {
	if (queue_is_empty(q)) return false;
	if (out) *out = q->data[q->head];
	q->head = (q->head + 1) % q->capacity;
	q->size--;
	return true;
}



