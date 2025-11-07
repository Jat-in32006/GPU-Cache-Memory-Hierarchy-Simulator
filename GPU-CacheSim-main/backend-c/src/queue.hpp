#ifndef QUEUE_HPP
#define QUEUE_HPP

#include <stdint.h>
#include <stdbool.h>
#include <vector>

typedef struct {
	std::vector<int> data;
	int head;
	int tail;
	int size;
	int capacity;
} IntQueue;

void queue_init(IntQueue *q, int capacity);
void queue_free(IntQueue *q);
bool queue_is_empty(const IntQueue *q);
bool queue_is_full(const IntQueue *q);
bool queue_push(IntQueue *q, int v);
bool queue_pop(IntQueue *q, int *out);

#endif // QUEUE_HPP



