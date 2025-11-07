#include "utils.hpp"
#include <iostream>
#include <string>
#include <vector>
#include <cctype>
#include <sstream>
#include <cstring>
#include <cctype>
#include <cstdlib>

static int parse_uint64(const char *s, uint64_t *out){
    if (!s || !*s) return -1;
    char *end = nullptr;
    unsigned long long v = 0ULL;
    if (s[0] == '0' && (s[1] == 'x' || s[1] == 'X')) v = strtoull(s, &end, 16);
    else v = strtoull(s, &end, 10);
    if (end == s) return -1;
    *out = (uint64_t)v;
    return 0;
}

int parse_trace_line(const char *line, TraceOp *out) {
    std::string s(line);
    size_t start = s.find_first_not_of(" \t\n\r");
    if (start == std::string::npos || s[start] == '#') return 1; // skip empty/comment

    std::stringstream ss(s);
    std::string t1, t2, t3;
    ss >> t1;
    if (ss.fail()) return -1;

    // Determine if first token is memory space tag
    int space = 0; // global default
    char op = 0;
    std::string addrStr;

    if (t1 == "shared" || t1 == "Shared") {
        space = 1;
        ss >> t2 >> t3;
        if (ss.fail()) return -1;
        if (t2.size() != 1 || (t2[0] != 'R' && t2[0] != 'W')) return -1;
        op = t2[0];
        addrStr = t3;
    } else if (t1 == "regs" || t1 == "registers" || t1 == "Registers") {
        space = 2;
        ss >> t2 >> t3;
        if (ss.fail()) return -1;
        if (t2.size() != 1 || (t2[0] != 'R' && t2[0] != 'W')) return -1;
        op = t2[0];
        addrStr = t3;
    } else if (t1 == "global" || t1 == "Global") {
        space = 0;
        ss >> t2 >> t3;
        if (ss.fail()) return -1;
        if (t2.size() != 1 || (t2[0] != 'R' && t2[0] != 'W')) return -1;
        op = t2[0];
        addrStr = t3;
    } else {
        // Format: <op> <addr>
        if (t1.size() != 1 || (t1[0] != 'R' && t1[0] != 'W')) return -1;
        op = t1[0];
        ss >> addrStr;
        if (ss.fail()) return -1;
    }

    uint64_t addr = 0;
    if (parse_uint64(addrStr.c_str(), &addr) != 0) return -1;

    out->op = op;
    out->addr = addr;
    out->space = space;
    return 0;
}

const char *policy_to_string(int p) {
	return p == 0 ? "FIFO" : (p == 1 ? "LRU" : "LFU");
}

int parse_cli(int argc, char **argv, CliArgs *out, char *errBuf, int errBufLen) {
	memset(out, 0, sizeof(*out));
	out->l1Sets = 8; out->l1Assoc = 4;
	out->l2Sets = 16; out->l2Assoc = 8;
	out->blockSize = 64; out->policy = 1; // LRU default
    out->sharedSets = 0; out->sharedAssoc = 0; out->sharedBlock = 0;
    out->regsSets = 0; out->regsAssoc = 0; out->regsBlock = 0;
	for (int i = 1; i < argc; ++i) {
		if (strcmp(argv[i], "--policy") == 0 && i + 1 < argc) {
			const char *p = argv[++i];
			if (strcmp(p, "FIFO") == 0) out->policy = 0;
			else if (strcmp(p, "LRU") == 0) out->policy = 1;
			else if (strcmp(p, "LFU") == 0) out->policy = 2;
			else { snprintf(errBuf, errBufLen, "Unknown policy %s", p); return -1; }
		} else if (strcmp(argv[i], "--l1_sets") == 0 && i + 1 < argc) out->l1Sets = (unsigned)atoi(argv[++i]);
		else if (strcmp(argv[i], "--l1_assoc") == 0 && i + 1 < argc) out->l1Assoc = (unsigned)atoi(argv[++i]);
		else if (strcmp(argv[i], "--l2_sets") == 0 && i + 1 < argc) out->l2Sets = (unsigned)atoi(argv[++i]);
		else if (strcmp(argv[i], "--l2_assoc") == 0 && i + 1 < argc) out->l2Assoc = (unsigned)atoi(argv[++i]);
		else if (strcmp(argv[i], "--block") == 0 && i + 1 < argc) out->blockSize = (unsigned)atoi(argv[++i]);
        else if (strcmp(argv[i], "--shared_sets") == 0 && i + 1 < argc) out->sharedSets = (unsigned)atoi(argv[++i]);
        else if (strcmp(argv[i], "--shared_assoc") == 0 && i + 1 < argc) out->sharedAssoc = (unsigned)atoi(argv[++i]);
        else if (strcmp(argv[i], "--shared_block") == 0 && i + 1 < argc) out->sharedBlock = (unsigned)atoi(argv[++i]);
        else if (strcmp(argv[i], "--regs_sets") == 0 && i + 1 < argc) out->regsSets = (unsigned)atoi(argv[++i]);
        else if (strcmp(argv[i], "--regs_assoc") == 0 && i + 1 < argc) out->regsAssoc = (unsigned)atoi(argv[++i]);
        else if (strcmp(argv[i], "--regs_block") == 0 && i + 1 < argc) out->regsBlock = (unsigned)atoi(argv[++i]);
		else if (strcmp(argv[i], "--json") == 0 && i + 1 < argc) out->jsonOut = argv[++i];
		else if (argv[i][0] != '-') out->tracePath = argv[i];
		else { snprintf(errBuf, errBufLen, "Unknown arg %s", argv[i]); return -1; }
	}
	if (!out->tracePath) { snprintf(errBuf, errBufLen, "Missing trace path"); return -1; }
	return 0;
}


