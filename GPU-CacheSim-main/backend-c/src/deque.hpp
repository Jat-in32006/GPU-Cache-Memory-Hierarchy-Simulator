#ifndef DEQUE_HPP
#define DEQUE_HPP

#include <vector>

typedef struct {
	std::vector<int> data;
	int head;
	int tail;
	int capacity;
} IntDeque;

void deque_init(IntDeque *dq, int capacity);
void deque_free(IntDeque *dq);
bool deque_is_empty(const IntDeque *dq);
bool deque_push_front(IntDeque *dq, int v);
bool deque_push_back(IntDeque *dq, int v);
bool deque_pop_back(IntDeque *dq, int *out);
bool deque_remove(IntDeque *dq, int v);

#endif // DEQUE_HPP



