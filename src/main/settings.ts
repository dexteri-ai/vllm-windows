import { app } from "electron";
import * as fs from "fs";
import * as path from "path";

export interface AppSettings {
  defaultModel: string;
  defaultPort: number;
  defaultGpuMemoryUtilization: number;
  defaultMaxModelLen: string;
  systemPrompt: string;
}

const defaults: AppSettings = {
  defaultModel: "",
  defaultPort: 8000,
  defaultGpuMemoryUtilization: 0.9,
  defaultMaxModelLen: "",
  systemPrompt: "",
};

function getSettingsPath(): string {
  return path.join(app.getPath("userData"), "settings.json");
}

export function loadSettings(): AppSettings {
  try {
    const raw = fs.readFileSync(getSettingsPath(), "utf-8");
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(settings: Partial<AppSettings>): AppSettings {
  const current = loadSettings();
  const merged = { ...current, ...settings };
  fs.mkdirSync(path.dirname(getSettingsPath()), { recursive: true });
  fs.writeFileSync(getSettingsPath(), JSON.stringify(merged, null, 2));
  return merged;
}
