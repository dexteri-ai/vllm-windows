import { runInWsl, checkWslInstalled, checkNvidiaGpu, checkPython, checkVllm, listDistros } from "./wsl";

export type SetupStep =
  | "install-wsl"
  | "install-distro"
  | "check-gpu"
  | "install-python"
  | "install-vllm";

export async function runSetupStep(step: SetupStep): Promise<{ success: boolean; message: string }> {
  switch (step) {
    case "install-wsl": {
      const installed = await checkWslInstalled();
      if (installed) return { success: true, message: "WSL2 is already installed." };
      return {
        success: false,
        message: "WSL2 is not installed. Please run 'wsl --install' in an elevated PowerShell and restart your computer.",
      };
    }

    case "install-distro": {
      const distros = await listDistros();
      if (distros.length > 0) return { success: true, message: `Found distro: ${distros[0]}` };
      return {
        success: false,
        message: "No WSL distro found. Please run 'wsl --install -d Ubuntu' in PowerShell.",
      };
    }

    case "check-gpu": {
      const hasGpu = await checkNvidiaGpu();
      if (hasGpu) return { success: true, message: "NVIDIA GPU detected in WSL." };
      return {
        success: false,
        message: "NVIDIA GPU not detected in WSL. Ensure you have the latest NVIDIA drivers installed on Windows.",
      };
    }

    case "install-python": {
      const hasPython = await checkPython();
      if (hasPython) return { success: true, message: "Python3 is available." };
      try {
        await runInWsl("sudo apt-get update && sudo apt-get install -y python3 python3-pip python3-venv");
        return { success: true, message: "Python3 installed successfully." };
      } catch (err) {
        return { success: false, message: `Failed to install Python: ${err}` };
      }
    }

    case "install-vllm": {
      const hasVllm = await checkVllm();
      if (hasVllm) return { success: true, message: "vLLM is already installed." };
      try {
        await runInWsl("pip3 install vllm");
        return { success: true, message: "vLLM installed successfully." };
      } catch (err) {
        return { success: false, message: `Failed to install vLLM: ${err}` };
      }
    }

    default:
      return { success: false, message: `Unknown step: ${step}` };
  }
}
