#include "cache_layer.hpp"
#include "utils.hpp"
#include <iostream>
#include <fstream>
#include <string>
#include <vector>
#include "gpu_memory_system.hpp"

static ReplacementPolicy to_policy(int p) {
	if (p == 0) return POLICY_FIFO;
	if (p == 2) return POLICY_LFU;
	return POLICY_LRU;
}

int main(int argc, char **argv) {
	CliArgs args;
    char err[256];
	if (parse_cli(argc, argv, &args, err, sizeof(err)) != 0) {
		std::cerr << "Error: " << err << std::endl;
		std::cerr << "Usage: " << argv[0] << " <trace.txt> [--policy FIFO|LRU|LFU] --l1_sets N --l1_assoc N --l2_sets N --l2_assoc N --block N [--shared_sets N --shared_assoc N --shared_block N] [--regs_sets N --regs_assoc N --regs_block N] [--json out.json]" << std::endl;
		return 1;
	}

	std::ifstream f(args.tracePath);
	if (!f.is_open()) {
		std::cerr << "Cannot open trace " << args.tracePath << std::endl;
		return 1;
	}

    CacheHierarchy H;
    if (args.l1Sets == 0 || args.l2Sets == 0) {
        init_default_hierarchy(&H, to_policy(args.policy));
    } else {
        init_hierarchy(&H, args.l1Sets, args.l1Assoc, args.l2Sets, args.l2Assoc, args.blockSize, to_policy(args.policy));
    }
    // Optional overrides for Shared/Registers configuration
    if (args.sharedSets && args.sharedAssoc && args.sharedBlock) {
        free_cache(&H.shared);
        init_cache(&H.shared, args.sharedSets, args.sharedAssoc, args.sharedBlock, to_policy(args.policy));
    }
    if (args.regsSets && args.regsAssoc && args.regsBlock) {
        free_cache(&H.regs);
        init_cache(&H.regs, args.regsSets, args.regsAssoc, args.regsBlock, to_policy(args.policy));
    }

	std::string line;
	TraceOp op;
	while (std::getline(f, line)) {
		int r = parse_trace_line(line.c_str(), &op);
		if (r == 1) continue; // skip
		if (r != 0) {
			std::cerr << "Skipping malformed line: " << line << std::endl;
			continue;
		}
		access_hierarchy(&H, op.op == 'W', op.addr, op.space);
	}
	f.close();

    H.stats.amatCycles = compute_amat(&H.stats);
    print_stats(&H.stats);
	if (args.jsonOut) {
		// Write stats + layer layout to JSON for frontend visualization
		if (write_full_json(&H, args.jsonOut) != 0) {
			std::cerr << "Failed to write " << args.jsonOut << std::endl;
		}
	}
	free_hierarchy(&H);
	return 0;
}


