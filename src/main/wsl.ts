import { execFile, spawn, ChildProcess } from "child_process";
import { promisify } from "util";

const exec = promisify(execFile);

export async function checkWslInstalled(): Promise<boolean> {
  try {
    await exec("wsl", ["--status"]);
    return true;
  } catch {
    return false;
  }
}

export async function listDistros(): Promise<string[]> {
  try {
    const { stdout } = await exec("wsl", ["-l", "-q"]);
    return stdout
      .split("\n")
      .map((s) => s.replace(/\0/g, "").trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function getDefaultDistro(): Promise<string | null> {
  const distros = await listDistros();
  return distros.length > 0 ? distros[0] : null;
}

export async function runInWsl(command: string, distro?: string, timeout = 60000): Promise<string> {
  const args = distro ? ["-d", distro, "--", "bash", "-lc", command] : ["--", "bash", "-lc", command];
  const { stdout } = await exec("wsl", args, { timeout });
  return stdout.trim();
}

export function spawnInWsl(command: string, distro?: string): ChildProcess {
  const args = distro ? ["-d", distro, "--", "bash", "-lc", command] : ["--", "bash", "-lc", command];
  return spawn("wsl", args);
}

export async function checkNvidiaGpu(): Promise<boolean> {
  try {
    await runInWsl("nvidia-smi > /dev/null 2>&1");
    return true;
  } catch {
    return false;
  }
}

export async function checkCuda(): Promise<boolean> {
  try {
    const output = await runInWsl("nvcc --version 2>/dev/null || python3 -c 'import torch; print(torch.cuda.is_available())' 2>/dev/null");
    return output.includes("True") || output.includes("release");
  } catch {
    return false;
  }
}

export async function checkPython(): Promise<boolean> {
  try {
    await runInWsl("python3 --version");
    return true;
  } catch {
    return false;
  }
}

export async function checkVllm(): Promise<boolean> {
  try {
    await runInWsl("python3 -c 'import vllm'");
    return true;
  } catch {
    return false;
  }
}

export async function getFullWslStatus() {
  const installed = await checkWslInstalled();
  if (!installed) {
    return {
      installed: false,
      distros: [],
      defaultDistro: null,
      hasNvidiaGpu: false,
      hasCuda: false,
      hasPython: false,
      hasVllm: false,
    };
  }
  const [distros, defaultDistro, hasNvidiaGpu, hasCuda, hasPython, hasVllm] = await Promise.all([
    listDistros(),
    getDefaultDistro(),
    checkNvidiaGpu(),
    checkCuda(),
    checkPython(),
    checkVllm(),
  ]);
  return { installed, distros, defaultDistro, hasNvidiaGpu, hasCuda, hasPython, hasVllm };
}
