import type { ModelDescriptor } from '@/app/types';

// SmolLM2-1.7B-Instruct (Apache 2.0). Bartowski community GGUF, Q4_K_M variant.
// Sha256 left empty intentionally: the downloader logs the observed hash on
// first run so a maintainer can pin it; runtime verification is enforced
// against this constant once set.
export const SMOLLM2_1_7B_Q4_K_M: ModelDescriptor = {
  id: 'smollm2-1.7b-instruct-q4_k_m',
  displayName: 'SmolLM2 1.7B Instruct (Q4_K_M)',
  filename: 'SmolLM2-1.7B-Instruct-Q4_K_M.gguf',
  url: 'https://huggingface.co/bartowski/SmolLM2-1.7B-Instruct-GGUF/resolve/main/SmolLM2-1.7B-Instruct-Q4_K_M.gguf?download=true',
  sha256: '',
  sizeBytes: 1_055_788_032,
  license: 'Apache-2.0',
  contextLength: 8192,
  recommendedRamMb: 3500,
  paramsBillions: 1.7,
};

export const DEFAULT_MODEL = SMOLLM2_1_7B_Q4_K_M;

export const MODEL_CATALOG: ModelDescriptor[] = [SMOLLM2_1_7B_Q4_K_M];
