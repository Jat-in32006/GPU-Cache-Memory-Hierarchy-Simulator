#ifndef UTILS_HPP
#define UTILS_HPP

#include <stdint.h>
#include <stdbool.h>

typedef struct {
	char op;       // 'R' or 'W'
	uint64_t addr; // parsed address
	int space;     // 0=global, 1=shared, 2=regs
} TraceOp;

typedef struct {
	const char *tracePath;
	const char *jsonOut;
	unsigned l1Sets;
	unsigned l1Assoc;
	unsigned l2Sets;
	unsigned l2Assoc;
	unsigned blockSize;
	// Optional: Shared/Registers configuration overrides
	unsigned sharedSets;
	unsigned sharedAssoc;
	unsigned sharedBlock;
	unsigned regsSets;
	unsigned regsAssoc;
	unsigned regsBlock;
	int policy; // 0 FIFO, 1 LRU, 2 LFU
} CliArgs;

int parse_trace_line(const char *line, TraceOp *out);
int parse_cli(int argc, char **argv, CliArgs *out, char *errBuf, int errBufLen);
const char *policy_to_string(int p);

#endif // UTILS_HPP



