
import type { Access } from '@/types';

// This file is now simplified to only export sample raw access patterns.
// The full `SimEvent` objects, including explanations and effects,
// are now generated dynamically by the `CacheSimulator`.

export const defaultTrace: Access[] = [
  { op: "R", addr: 100 }, { op: "W", addr: 200 }, { op: "R", addr: 100 },
  { op: "R", addr: 300 }, { op: "R", addr: 400 }, { op: "W", addr: 500 },
  { op: "R", addr: 600 }, { op: "R", addr: 200 }
];

export const sequentialTrace: Access[] = Array.from({ length: 16 }, (_, i) => ({
  op: "R", addr: 1000 + i * 64
}));

export const stridedTrace: Access[] = Array.from({ length: 16 }, (_, i) => ({
  op: "R", addr: 2000 + i * 1024
}));

export const randomTrace: Access[] = [
  { op: "R", addr: 3001 },
  { op: "R", addr: 8023 },
  { op: "R", addr: 3001 },
  { op: "R", addr: 5412 },
  { op: "W", addr: 9999 },
  { op: "R", addr: 1234 },
];
