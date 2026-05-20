import { initLlama, releaseAllLlama, type LlamaContext } from 'llama.rn';

import { LLM_CONTEXT_TOKENS } from '@/app/constants';

export interface GenerateOptions {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  onToken: (token: string) => void;
  signal?: AbortSignal;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading'; promise: Promise<LlamaContext>; modelPath: string }
  | { kind: 'ready'; ctx: LlamaContext; modelPath: string };

class LlmServiceImpl {
  private state: LoadState = { kind: 'idle' };
  private queue: Promise<unknown> = Promise.resolve();

  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.queue.then(fn, fn);
    this.queue = next.catch(() => undefined);
    return next;
  }

  isReady(): boolean {
    return this.state.kind === 'ready';
  }

  currentModelPath(): string | null {
    return this.state.kind === 'ready' ? this.state.modelPath : null;
  }

  async load(modelPath: string): Promise<void> {
    await this.serial(async () => {
      if (this.state.kind === 'ready' && this.state.modelPath === modelPath) return;
      if (this.state.kind === 'ready') {
        await releaseAllLlama();
        this.state = { kind: 'idle' };
      }
      const promise = initLlama({
        model: modelPath,
        n_ctx: LLM_CONTEXT_TOKENS,
        n_gpu_layers: 99,
        use_mlock: false,
        use_mmap: true,
      });
      this.state = { kind: 'loading', promise, modelPath };
      try {
        const ctx = await promise;
        this.state = { kind: 'ready', ctx, modelPath };
      } catch (err) {
        this.state = { kind: 'idle' };
        throw err;
      }
    });
  }

  async unload(): Promise<void> {
    await this.serial(async () => {
      if (this.state.kind !== 'idle') {
        try {
          await releaseAllLlama();
        } catch {
          // best-effort
        }
        this.state = { kind: 'idle' };
      }
    });
  }

  async generate(opts: GenerateOptions): Promise<string> {
    return this.serial(async () => {
      if (this.state.kind !== 'ready') {
        throw new Error('LLM not loaded. Call load(modelPath) first.');
      }
      const { ctx } = this.state;
      const { systemPrompt, userPrompt, maxTokens = 512, temperature = 0.7, onToken, signal } = opts;

      let aborted = false;
      const abortListener = () => {
        aborted = true;
        ctx.stopCompletion?.().catch(() => undefined);
      };
      signal?.addEventListener('abort', abortListener);

      try {
        const result = await ctx.completion(
          {
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            n_predict: maxTokens,
            temperature,
            stop: ['</s>', '<|im_end|>', '<|endoftext|>'],
          },
          (data: { token: string }) => {
            if (aborted) return;
            if (data.token) onToken(data.token);
          },
        );
        return result?.text ?? '';
      } finally {
        signal?.removeEventListener('abort', abortListener);
      }
    });
  }
}

export const LlmService = new LlmServiceImpl();
