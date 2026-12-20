<div align="center">

# 🧠 GPU Cache Memory Hierarchy Simulator

**A C++ GPU cache simulator with a Next.js dashboard to configure, run and visualise it.**

![C++](https://img.shields.io/badge/C++-00599C?style=flat-square&logo=cplusplus&logoColor=white) ![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)

</div>

## 📦 What is in this repo

| Path | What it is |
|---|---|
| `GPU-CacheSim-main/` | The full project: C++ simulator in `backend-c/` and the Next.js dashboard |
| `GPU_Cache_Simulator_Complete_Documentation.pdf` | Complete written documentation |

## ✨ Features

- Simulation engine for **L1 / L2 caches and global memory** driven by a memory trace
- Eviction policies: **FIFO, LRU, LFU**
- Statistics: hits, misses, hit rate, global accesses, **AMAT**
- Cache layout view: sets, ways, tags, valid / dirty / status
- Config panel for sets, ways, block size and policy
- Default latencies: L1 = 4 cycles, L2 = 12 cycles, global = 300 cycles

## 🧩 Architecture

```mermaid
flowchart LR
    T[Trace file] --> B[C++ simulator]
    P[Policy and cache config] --> B
    B --> J[output.json]
    J --> A[Next.js /api/simulate]
    A --> D[Dashboard: stats, charts, layout]
```

## 🚀 Getting started

```bash
cd GPU-CacheSim-main

# 1) Build the simulator (needs make and a C++17 compiler)
cd backend-c && make && cd ..

# 2) Run the dashboard
npm install
npm run dev          # http://localhost:3000
```

CLI usage and all simulator options are in
[`GPU-CacheSim-main/backend-c/README.md`](GPU-CacheSim-main/backend-c/README.md).

## ℹ️ Status

Persistence is in memory only. Saving configurations to a database is planned.
