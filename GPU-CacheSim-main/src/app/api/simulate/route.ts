import { NextRequest, NextResponse } from "next/server";
import { spawn } from "child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

type Body = {
	policy?: "FIFO" | "LRU" | "LFU";
	l1_sets?: number;
	l1_assoc?: number;
	l2_sets?: number;
	l2_assoc?: number;
	block?: number;
	// Optional overrides for Shared/Registers
	shared_sets?: number;
	shared_assoc?: number;
	shared_block?: number;
	regs_sets?: number;
	regs_assoc?: number;
	regs_block?: number;
	trace?: string; // optional custom trace content
};

function runPowerShellFile(filePath: string): Promise<{ code: number; stdout: string; stderr: string }>{
	return new Promise((resolve) => {
		const child = spawn("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", filePath]);
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (data) => (stdout += data.toString()));
		child.stderr.on("data", (data) => (stderr += data.toString()));
		child.on("close", (code) => resolve({ code: code ?? 0, stdout, stderr }));
	});
}

export async function POST(req: NextRequest) {
	try {
    const body = (await req.json().catch(() => ({}))) as Body;
		const policy = body.policy ?? "LRU";
		const l1_sets = body.l1_sets ?? 8;
		const l1_assoc = body.l1_assoc ?? 4;
		const l2_sets = body.l2_sets ?? 16;
		const l2_assoc = body.l2_assoc ?? 8;
		const block = body.block ?? 64;
		const shared_sets = body.shared_sets;
		const shared_assoc = body.shared_assoc;
		const shared_block = body.shared_block;
		const regs_sets = body.regs_sets;
		const regs_assoc = body.regs_assoc;
		const regs_block = body.regs_block;

    // Resolve backend executable path
    const exePath = process.env.BACKEND_EXECUTABLE_PATH || join(process.cwd(), "backend-c", "build", "gpu_cache_sim.exe");

		// Build only if executable is missing
        if (!existsSync(exePath)) {
            const buildScript = join(process.cwd(), "backend-c", "scripts", "build.ps1");
            const build = await runPowerShellFile(buildScript);
			if (build.code !== 0) {
				return NextResponse.json({ error: "Build failed", stderr: build.stderr }, { status: 500 });
			}
            if (!existsSync(exePath)) {
                return NextResponse.json({ error: "Backend executable not found after build", details: `The backend executable was not found at ${exePath}.` }, { status: 500 });
            }
        }

		// Create temp trace if user provided one; else use default
        let tracePath = join(process.cwd(), "backend-c", "data", "memory_trace.txt");
		let tempDir: string | null = null;
		if (body.trace && body.trace.trim().length > 0) {
			tempDir = mkdtempSync(join(tmpdir(), "gpusim-"));
			tracePath = join(tempDir, "trace.txt");
			writeFileSync(tracePath, body.trace, "utf8");
		}

        // Probe support for auxiliary flags (Shared/Regs) by inspecting usage output
        // Some older binaries may not recognize --shared_* / --regs_*; in that case, skip them
        const probe = await new Promise<{ stdout: string; stderr: string }>((resolve) => {
            const child = spawn(exePath, []);
            let stdout = "";
            let stderr = "";
            child.stdout.on("data", (d) => (stdout += d.toString()));
            child.stderr.on("data", (d) => (stderr += d.toString()));
            child.on("close", () => resolve({ stdout, stderr }));
        }).catch(() => ({ stdout: "", stderr: "" } as { stdout: string; stderr: string }));
        const usageText = (probe.stderr || probe.stdout || "").toString();
        const supportsAux = usageText.includes("--shared_sets") && usageText.includes("--regs_sets");

		// Build simulator args
		const simArgs = [tracePath,
			"--policy", policy,
			"--l1_sets", String(l1_sets),
			"--l1_assoc", String(l1_assoc),
			"--l2_sets", String(l2_sets),
			"--l2_assoc", String(l2_assoc),
			"--block", String(block),
			"--json", join(process.cwd(), "backend-c", "build", "output.json")
		];

        if (supportsAux) {
            if (shared_sets && shared_assoc && shared_block) {
                simArgs.push("--shared_sets", String(shared_sets));
                simArgs.push("--shared_assoc", String(shared_assoc));
                simArgs.push("--shared_block", String(shared_block));
            }
            if (regs_sets && regs_assoc && regs_block) {
                simArgs.push("--regs_sets", String(regs_sets));
                simArgs.push("--regs_assoc", String(regs_assoc));
                simArgs.push("--regs_block", String(regs_block));
            }
        }

		const child = spawn(exePath, simArgs, { stdio: ["ignore", "pipe", "pipe"] });
		let stdout = "";
		let stderr = "";
		child.stdout.on("data", (d) => stdout += d.toString());
		child.stderr.on("data", (d) => stderr += d.toString());
		const code: number = await new Promise((resolve) => child.on("close", (c) => resolve(c ?? 0)));

		// Read JSON output
		const outPath = join(process.cwd(), "backend-c", "build", "output.json");
		const raw = readFileSync(outPath, "utf8");
		if (tempDir) rmSync(tempDir, { recursive: true, force: true });
		if (code !== 0) return NextResponse.json({ error: "Simulation failed", stdout, stderr }, { status: 500 });
		return NextResponse.json(JSON.parse(raw));
	} catch (err) {
		return NextResponse.json({ error: "Unexpected server error", details: String(err) }, { status: 500 });
	}
}


