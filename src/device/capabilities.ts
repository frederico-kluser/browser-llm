import DeviceInfo from 'react-native-device-info';
import { Platform } from 'react-native';

export interface DeviceCapabilities {
  totalRamMb: number;
  isLowRam: boolean;
  freeDiskMb: number;
  os: 'ios' | 'android' | 'other';
  osVersion: string;
  model: string;
  abis: string[];
}

export async function detectCapabilities(): Promise<DeviceCapabilities> {
  const [totalRam, isLowRam, freeDisk, abis, model] = await Promise.all([
    Promise.resolve(DeviceInfo.getTotalMemory()).catch(() => 0),
    Promise.resolve(DeviceInfo.isLowRamDevice()).catch(() => false),
    Promise.resolve(DeviceInfo.getFreeDiskStorage()).catch(() => 0),
    Promise.resolve(DeviceInfo.supportedAbis()).catch(() => [] as string[]),
    Promise.resolve(DeviceInfo.getModel()).catch(() => 'unknown'),
  ]);

  return {
    totalRamMb: Math.round(totalRam / (1024 * 1024)),
    isLowRam,
    freeDiskMb: Math.round(freeDisk / (1024 * 1024)),
    os: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'other',
    osVersion: String(Platform.Version),
    model,
    abis,
  };
}

export function canRunDefaultModel(caps: DeviceCapabilities): { ok: boolean; reason?: string } {
  if (caps.totalRamMb && caps.totalRamMb < 2800) {
    return { ok: false, reason: `Device only has ~${caps.totalRamMb} MB RAM; need ~3 GB.` };
  }
  if (caps.freeDiskMb && caps.freeDiskMb < 1500) {
    return { ok: false, reason: `Only ${caps.freeDiskMb} MB free disk; model needs ~1 GB plus headroom.` };
  }
  return { ok: true };
}
