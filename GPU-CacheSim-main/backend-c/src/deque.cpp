#include "deque.hpp"
#include <vector>
#include <algorithm>

static int next_idx(int i, int cap) { return (i + 1) % cap; }
static int prev_idx(int i, int cap) { return (i - 1 + cap) % cap; }

void deque_init(IntDeque *dq, int capacity) {
	dq->capacity = capacity + 1; // one empty slot
	dq->data.resize(dq->capacity);
	dq->head = 0;
	dq->tail = 0;
}

void deque_free(IntDeque *dq) {
	dq->data.clear();
	dq->head = dq->tail = dq->capacity = 0;
}

bool deque_is_empty(const IntDeque *dq) { return dq->head == dq->tail; }

static bool is_full(const IntDeque *dq) { return next_idx(dq->tail, dq->capacity) == dq->head; }

bool deque_push_front(IntDeque *dq, int v) {
	if (is_full(dq)) return false;
	dq->head = prev_idx(dq->head, dq->capacity);
	dq->data[dq->head] = v;
	return true;
}

bool deque_push_back(IntDeque *dq, int v) {
	if (is_full(dq)) return false;
	dq->data[dq->tail] = v;
	dq->tail = next_idx(dq->tail, dq->capacity);
	return true;
}

bool deque_pop_back(IntDeque *dq, int *out) {
	if (deque_is_empty(dq)) return false;
	dq->tail = prev_idx(dq->tail, dq->capacity);
	if (out) *out = dq->data[dq->tail];
	return true;
}

bool deque_remove(IntDeque *dq, int v) {
    if (deque_is_empty(dq)) return false;
    auto it = std::find(dq->data.begin() + dq->head, dq->data.begin() + dq->tail, v);
    if (it != dq->data.begin() + dq->tail) {
        dq->data.erase(it);
        dq->tail = prev_idx(dq->tail, dq->capacity);
        return true;
    }
	return false;
}


