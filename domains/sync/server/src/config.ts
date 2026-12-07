import { CLI_BINARY, ConfigEnv, DEFAULT_DEBOUNCE_MS, DEFAULT_POLL_INTERVAL_MS } from "./constants";

export interface SyncConfig {
  localFolder: string;
  remoteFolder: string;
  stateFile: string;
  pollIntervalMs: number;
  debounceMs: number;
  cliPath: string;
}

export function loadConfig(env: Record<string, string | undefined>): SyncConfig {
  return {
    localFolder: required(env, ConfigEnv.LocalFolder),
    remoteFolder: required(env, ConfigEnv.RemoteFolder),
    stateFile: required(env, ConfigEnv.StateFile),
    pollIntervalMs: optionalNumber(env, ConfigEnv.PollIntervalMs, DEFAULT_POLL_INTERVAL_MS),
    debounceMs: optionalNumber(env, ConfigEnv.DebounceMs, DEFAULT_DEBOUNCE_MS),
    cliPath: env[ConfigEnv.CliPath] || CLI_BINARY,
  };
}

function required(env: Record<string, string | undefined>, key: ConfigEnv): string {
  const value = env[key];
  if (!value) throw new Error(`Missing required environment variable ${key}`);
  return value;
}

function optionalNumber(
  env: Record<string, string | undefined>,
  key: ConfigEnv,
  fallback: number,
): number {
  const raw = env[key];
  if (raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`Invalid value for ${key}`);
  return parsed;
}
