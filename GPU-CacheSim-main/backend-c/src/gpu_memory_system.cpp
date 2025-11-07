#include "gpu_memory_system.hpp"

void init_default_hierarchy(CacheHierarchy *h, ReplacementPolicy policy){
    uint32_t l1Sets = compute_sets(L1_CACHE_SIZE_BYTES, L1_ASSOCIATIVITY, L1_BLOCK_SIZE_BYTES);
    uint32_t l2Sets = compute_sets(L2_CACHE_SIZE_BYTES, L2_ASSOCIATIVITY, L2_BLOCK_SIZE_BYTES);
    if (l1Sets == 0) l1Sets = 8;
    if (l2Sets == 0) l2Sets = 16;
    init_hierarchy(h, l1Sets, L1_ASSOCIATIVITY, l2Sets, L2_ASSOCIATIVITY, L1_BLOCK_SIZE_BYTES, policy);
}

double compute_amat(const Stats *s){
    // Generalized AMAT for Registers -> Shared -> L1 -> L2 -> Global
    double totalRegs = (double)(s->regsHits + s->regsMisses);
    double missRateRegs = totalRegs > 0.0 ? (s->regsMisses / totalRegs) : 1.0;

    double totalShared = (double)(s->sharedHits + s->sharedMisses);
    double missRateShared = totalShared > 0.0 ? (s->sharedMisses / totalShared) : 1.0;

    double totalL1 = (double)(s->l1Hits + s->l1Misses);
    double missRateL1 = totalL1 > 0.0 ? (s->l1Misses / totalL1) : 1.0;

    double totalL2 = (double)(s->l2Hits + s->l2Misses);
    double missRateL2 = totalL2 > 0.0 ? (s->l2Misses / totalL2) : 1.0;

    // AMAT = Reg + mR*(Shared + mS*(L1 + m1*(L2 + m2*Mem)))
    return REGISTER_LATENCY_CYCLES
        + missRateRegs * (SHARED_LATENCY_CYCLES
        + missRateShared * (L1_LATENCY_CYCLES
        + missRateL1 * (L2_LATENCY_CYCLES
        + missRateL2 * GLOBAL_LATENCY_CYCLES)));
}


