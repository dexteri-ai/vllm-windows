import { useState } from "react";
import { CheckCircle2, XCircle, Loader2, ArrowRight, RotateCcw, AlertTriangle } from "lucide-react";

interface Props {
  onComplete: () => void;
}

type StepStatus = "pending" | "checking" | "pass" | "fail";

interface Step {
  id: string;
  label: string;
  description: string;
  status: StepStatus;
  message: string;
}

const initialSteps: Step[] = [
  { id: "install-wsl", label: "WSL2", description: "Windows Subsystem for Linux", status: "pending", message: "" },
  { id: "install-distro", label: "Linux Distro", description: "Ubuntu or compatible distro", status: "pending", message: "" },
  { id: "check-gpu", label: "NVIDIA GPU", description: "GPU access in WSL", status: "pending", message: "" },
  { id: "install-python", label: "Python", description: "Python 3.x runtime", status: "pending", message: "" },
  { id: "install-vllm", label: "vLLM", description: "vLLM inference engine", status: "pending", message: "" },
];

export default function SetupWizard({ onComplete }: Props) {
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [running, setRunning] = useState(false);
  const [retryingStep, setRetryingStep] = useState<string | null>(null);

  function updateStep(id: string, update: Partial<Step>) {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, ...update } : s)));
  }

  async function runChecks() {
    setRunning(true);
    // Reset all steps
    setSteps(initialSteps.map((s) => ({ ...s, status: "pending", message: "" })));

    // Run all checks (don't stop on first failure)
    for (const step of initialSteps) {
      updateStep(step.id, { status: "checking" });
      try {
        const result = await window.api.runSetupStep(step.id);
        updateStep(step.id, {
          status: result.success ? "pass" : "fail",
          message: result.message,
        });
      } catch (err) {
        updateStep(step.id, { status: "fail", message: String(err) });
      }
    }

    setRunning(false);
  }

  async function retryStep(stepId: string) {
    setRetryingStep(stepId);
    updateStep(stepId, { status: "checking", message: "" });
    try {
      const result = await window.api.runSetupStep(stepId);
      updateStep(stepId, {
        status: result.success ? "pass" : "fail",
        message: result.message,
      });
    } catch (err) {
      updateStep(stepId, { status: "fail", message: String(err) });
    }
    setRetryingStep(null);
  }

  const allPassed = steps.every((s) => s.status === "pass");
  const hasFailures = steps.some((s) => s.status === "fail");
  const hasRun = steps.some((s) => s.status !== "pending");

  return (
    <div className="h-screen flex flex-col bg-neutral-950">
      <div className="drag-region h-9 shrink-0" />

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md px-6">
          <h1 className="text-xl font-semibold mb-1">Setup</h1>
          <p className="text-sm text-neutral-400 mb-8">
            vLLM Windows needs a few things configured in WSL2.
          </p>

          <div className="space-y-3 mb-8">
            {steps.map((step) => (
              <div
                key={step.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-neutral-900 border border-neutral-800"
              >
                <div className="mt-0.5">
                  {step.status === "pass" && <CheckCircle2 size={16} className="text-emerald-400" />}
                  {step.status === "fail" && <XCircle size={16} className="text-red-400" />}
                  {step.status === "checking" && <Loader2 size={16} className="text-amber-400 animate-spin" />}
                  {step.status === "pending" && <div className="w-4 h-4 rounded-full border border-neutral-700" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{step.label}</div>
                  <div className="text-xs text-neutral-500">{step.description}</div>
                  {step.message && (
                    <div className={`text-xs mt-1 ${step.status === "fail" ? "text-red-400" : "text-neutral-400"}`}>
                      {step.message}
                    </div>
                  )}
                </div>
                {/* Retry button for failed steps */}
                {step.status === "fail" && !running && (
                  <button
                    onClick={() => retryStep(step.id)}
                    disabled={retryingStep === step.id}
                    className="mt-0.5 p-1 rounded hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors"
                    title="Retry this step"
                  >
                    <RotateCcw size={14} className={retryingStep === step.id ? "animate-spin" : ""} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {allPassed ? (
            <div className="text-center text-emerald-400 text-sm font-medium">
              All checks passed! Launching...
              {/* Auto-proceed after 1.5s */}
              <AutoProceed onComplete={onComplete} />
            </div>
          ) : (
            <div className="space-y-3">
              <button
                onClick={runChecks}
                disabled={running}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white text-black text-sm font-medium hover:bg-neutral-200 transition-colors disabled:opacity-50"
              >
                {running ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    {hasRun ? "Re-run Checks" : "Run Setup Checks"}
                    <ArrowRight size={14} />
                  </>
                )}
              </button>

              {/* Skip button when there are failures */}
              {hasFailures && !running && (
                <button
                  onClick={onComplete}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-neutral-700 text-neutral-400 text-sm hover:text-neutral-200 hover:border-neutral-500 transition-colors"
                >
                  <AlertTriangle size={14} />
                  Skip and Continue Anyway
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AutoProceed({ onComplete }: { onComplete: () => void }) {
  useState(() => {
    setTimeout(onComplete, 1500);
  });
  return null;
}
