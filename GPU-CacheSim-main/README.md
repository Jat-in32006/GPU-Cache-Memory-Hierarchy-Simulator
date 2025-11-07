# GPU CacheSim Dashboard

A full-stack GPU cache simulation dashboard featuring a C++ backend simulator and a Next.js frontend. It aligns with the project blueprint and provides:

- Simulation engine with L1/L2 caches and global memory
- Trace ingestion via frontend and CLI
- Statistics panel with hits/misses, hit rates, global accesses, AMAT
- Cache layout visualization (sets, ways, tags, valid/dirty, status)
- Config panel for sets/ways/block size/eviction policy

## Backend (C++)

### Build

- Requirements: `make`, `g++` (or MSVC), Windows tested
- Run: `cd backend-c && make`
- Output: `backend-c/bin/gpu_cache_sim.exe`

### Run

```
backend-c/bin/gpu_cache_sim.exe \
  --trace <path_to_trace.txt> \
  --policy <0|1|2>  # 0=FIFO, 1=LRU, 2=LFU \
  --output <path_to_output.json>
```

- Example: `backend-c/bin/gpu_cache_sim.exe --trace sample_trace.txt --policy 1 --output output.json`
- Default latencies (per docs): L1=4 cycles, L2=12 cycles, Global=300 cycles

## Frontend (Next.js)

### Dev Server

```
npm install
npm run dev
```

- Open `http://localhost:3000`
- The dashboard loads and uses the backend executable to run simulations via the `/api/simulate` route.

### Features

- Upload/select a trace and configure cache parameters
- Start/pause/step through simulation events
- View per-layer stats and AMAT, hit/miss charts
- Visualize cache sets/ways with block status and tags

## Notes & Alignment

- Persistence: Currently in-memory only. The blueprint mentions local Cloud SQL persistence; this is planned as a follow-up enhancement.
- Styling: Fonts and color palette align with design specs (Inter, Space Grotesk, Source Code Pro; palette from globals.css).
- Documentation coverage: Key headers and modules include inline comments; CLI usage documented in `backend-c/README.md`.

## Repository Structure

- `backend-c/` — C++ simulator, build via `make`
- `src/app/` — Next.js app, API route for simulation
- `src/components/dashboard/` — Dashboard UI components
- `docs/blueprint.md` — Project blueprint and design guidelines
