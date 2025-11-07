export type BackendRequest = {
	policy: "FIFO" | "LRU" | "LFU";
	l1_sets: number;
	l1_assoc: number;
	l2_sets: number;
	l2_assoc: number;
	block: number;
	trace: string;
	// Optional overrides for Shared/Registers
	shared_sets?: number;
	shared_assoc?: number;
	shared_block?: number;
	regs_sets?: number;
	regs_assoc?: number;
	regs_block?: number;
};

export type BackendResponse = {
	stdout: string;
	stderr: string;
	code: number;
	json?: {
		l1: { hits: number; misses: number };
		l2: { hits: number; misses: number };
		global_accesses: number;
		evictions: { l1: number; l2: number };
		amat_cycles: number;
		registers?: { hits: number; misses: number; evictions?: number };
		shared?: { hits: number; misses: number; evictions?: number };
		layers?: {
			registers?: { set: number; blocks: { tag: string; valid: boolean; dirty: boolean; lastUsed: number; freq: number }[] }[];
			shared?: { set: number; blocks: { tag: string; valid: boolean; dirty: boolean; lastUsed: number; freq: number }[] }[];
		};
	};
};

export async function runSimulation(req: BackendRequest): Promise<BackendResponse> {
	const res = await fetch("/api/simulate", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(req),
	});
	if (!res.ok) {
		const text = await res.text();
		throw new Error(`Backend error: ${res.status} ${text}`);
	}
	return (await res.json()) as BackendResponse;
}


