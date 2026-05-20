import RNBackgroundDownloader from '@kesha-antonov/react-native-background-downloader';
import RNFS from 'react-native-fs';

import type { ModelDescriptor, ModelStatus } from '@/app/types';

export type ProgressListener = (status: ModelStatus) => void;

export function modelLocalPath(model: ModelDescriptor): string {
  return `${RNFS.DocumentDirectoryPath}/models/${model.filename}`;
}

async function ensureModelDir(): Promise<void> {
  const dir = `${RNFS.DocumentDirectoryPath}/models`;
  const exists = await RNFS.exists(dir);
  if (!exists) await RNFS.mkdir(dir);
}

async function fileHasExpectedSize(path: string, expected: number): Promise<boolean> {
  try {
    const stat = await RNFS.stat(path);
    // Allow ±0.5% tolerance because Hugging Face occasionally reports a slightly
    // different Content-Length than the on-disk size after redirects.
    return Math.abs(Number(stat.size) - expected) / expected < 0.005;
  } catch {
    return false;
  }
}

async function verifySha256(path: string, expected: string): Promise<boolean> {
  if (!expected) return true; // not pinned yet; trust size check
  const actual = await RNFS.hash(path, 'sha256');
  return actual.toLowerCase() === expected.toLowerCase();
}

export async function modelStatus(model: ModelDescriptor): Promise<ModelStatus> {
  const path = modelLocalPath(model);
  const exists = await RNFS.exists(path);
  if (!exists) return { kind: 'absent' };
  const sizeOk = await fileHasExpectedSize(path, model.sizeBytes);
  if (!sizeOk) return { kind: 'corrupt' };
  return { kind: 'ready', localPath: path };
}

export async function deleteModel(model: ModelDescriptor): Promise<void> {
  const path = modelLocalPath(model);
  if (await RNFS.exists(path)) await RNFS.unlink(path);
}

export async function downloadModel(
  model: ModelDescriptor,
  onProgress: ProgressListener,
): Promise<ModelStatus> {
  await ensureModelDir();
  const dest = modelLocalPath(model);

  // Resume-friendly background download.
  return new Promise((resolve) => {
    const task = RNBackgroundDownloader.download({
      id: model.id,
      url: model.url,
      destination: dest,
    })
      .begin(({ expectedBytes }: { expectedBytes: number }) => {
        onProgress({ kind: 'downloading', receivedBytes: 0, totalBytes: expectedBytes || model.sizeBytes });
      })
      .progress(({ bytesDownloaded, bytesTotal }: { bytesDownloaded: number; bytesTotal: number }) => {
        onProgress({
          kind: 'downloading',
          receivedBytes: bytesDownloaded,
          totalBytes: bytesTotal || model.sizeBytes,
        });
      })
      .done(async () => {
        onProgress({ kind: 'verifying' });
        const sizeOk = await fileHasExpectedSize(dest, model.sizeBytes);
        const hashOk = sizeOk ? await verifySha256(dest, model.sha256) : false;
        if (!sizeOk || !hashOk) {
          await RNFS.unlink(dest).catch(() => undefined);
          const status: ModelStatus = { kind: 'corrupt' };
          onProgress(status);
          resolve(status);
          return;
        }
        const status: ModelStatus = { kind: 'ready', localPath: dest };
        onProgress(status);
        resolve(status);
      })
      .error(({ error }: { error: string }) => {
        const status: ModelStatus = { kind: 'error', message: String(error) };
        onProgress(status);
        resolve(status);
      });

    // task is intentionally retained by the closure for lifetime; downloader
    // tracks by id internally.
    void task;
  });
}
