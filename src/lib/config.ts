/**
 * Server-only config module.
 *
 * Priority: conductor.config.json (project root) > .env.local / env vars.
 * The config file is read with a 1-second TTL so changes from the settings
 * page propagate to the next request without a server restart.
 */

import fs from "fs";
import path from "path";

export type ConductorConfig = {
  serverUrl: string;
  keyId: string;
  keySecret: string;
};

const CONFIG_PATH = path.join(process.cwd(), "conductor.config.json");

type FileConfig = Partial<ConductorConfig>;

let _cache: { config: ConductorConfig; hash: string; readAt: number } | null = null;
const CACHE_TTL_MS = 1_000;

function readFile(): FileConfig {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8")) as FileConfig;
  } catch {
    return {};
  }
}

function normalize(url: string): string {
  return url.trim().replace(/\/$/, "");
}

export function getConfig(): ConductorConfig {
  const now = Date.now();
  if (_cache && now - _cache.readAt < CACHE_TTL_MS) return _cache.config;

  const file = readFile();

  const config: ConductorConfig = {
    serverUrl: normalize(file.serverUrl ?? process.env.CONDUCTOR_SERVER_URL ?? ""),
    keyId: (file.keyId ?? process.env.ORKES_KEY_ID ?? "").trim(),
    keySecret: (file.keySecret ?? process.env.ORKES_KEY_SECRET ?? "").trim(),
  };

  const hash = `${config.serverUrl}|${config.keyId}|${config.keySecret}`;
  _cache = { config, hash, readAt: now };
  return config;
}

/** Returns the hash of the last-read config — used by conductor.ts to detect changes. */
export function getConfigHash(): string {
  return _cache?.hash ?? "";
}

export function invalidateConfigCache(): void {
  _cache = null;
}

export function saveConfig(next: ConductorConfig): void {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2) + "\n", "utf-8");
  invalidateConfigCache();
}

/** Read current file config without merging env vars — for the settings route. */
export function readRawFileConfig(): FileConfig {
  return readFile();
}
