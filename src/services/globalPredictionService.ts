import { WinGoMode } from './lotteryService';
import { BuiltInStrategyConfig } from '../logic/builtInStrategiesEngine';
import { SelfLearningState } from '../logic/aiSelfLearningEngine';
import {
  GlobalLockedPrediction,
  SettledGlobalRoundInfo,
} from '../logic/globalPredictionEngine';
import { getLicenseAuthHeaders } from './licenseService';

export interface GlobalPredictionResponse {
  ok: boolean;
  prediction?: GlobalLockedPrediction;
  settledRound?: SettledGlobalRoundInfo | null;
  strategyConfig?: BuiltInStrategyConfig;
  selfLearningState?: SelfLearningState;
  drawsCount?: number;
  serverTime?: number;
  error?: string;
}

export interface GlobalStrategySettingsResponse {
  ok: boolean;
  config?: BuiltInStrategyConfig;
  prediction?: GlobalLockedPrediction | null;
  selfLearningState?: SelfLearningState | null;
  serverTime?: number;
  error?: string;
}

export async function fetchGlobalPrediction(
  mode: WinGoMode
): Promise<GlobalPredictionResponse | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(`/api/global-prediction?type=${encodeURIComponent(mode)}`, {
      cache: 'no-store',
      headers: getLicenseAuthHeaders(),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!resp.ok) return null;
    const data = (await resp.json()) as GlobalPredictionResponse;
    return data && data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function refreshGlobalPrediction(
  mode: WinGoMode,
  recoveryMode?: boolean
): Promise<GlobalPredictionResponse | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch('/api/global-prediction/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getLicenseAuthHeaders() },
      signal: controller.signal,
      body: JSON.stringify({
        gameMode: mode,
        ...(typeof recoveryMode === 'boolean' ? { recoveryMode } : {}),
      }),
    });
    clearTimeout(timeoutId);
    if (!resp.ok) return null;
    const data = (await resp.json()) as GlobalPredictionResponse;
    return data && data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function fetchGlobalStrategySettings(): Promise<GlobalStrategySettingsResponse | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch('/api/global-strategy-settings', {
      cache: 'no-store',
      headers: getLicenseAuthHeaders(),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!resp.ok) return null;
    const data = (await resp.json()) as GlobalStrategySettingsResponse;
    return data && data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function saveGlobalStrategySettings(
  config: BuiltInStrategyConfig,
  mode?: WinGoMode
): Promise<GlobalStrategySettingsResponse | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch('/api/global-strategy-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getLicenseAuthHeaders() },
      signal: controller.signal,
      body: JSON.stringify({
        config,
        ...(mode ? { gameMode: mode } : {}),
      }),
    });
    clearTimeout(timeoutId);
    if (!resp.ok) return null;
    const data = (await resp.json()) as GlobalStrategySettingsResponse;
    return data && data.ok ? data : null;
  } catch {
    return null;
  }
}
