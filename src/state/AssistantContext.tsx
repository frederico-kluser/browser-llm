import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';

import type { AssistantMessage, AssistantPreset, ExtractedPage, ModelStatus } from '@/app/types';
import { LlmService } from '@/llm/LlmService';
import { downloadModel, modelStatus, modelLocalPath } from '@/llm/downloader';
import { DEFAULT_MODEL } from '@/llm/modelCatalog';
import { buildPrompt } from '@/llm/prompts';
import { uid } from '@/utils/helpers';

interface State {
  open: boolean;
  messages: AssistantMessage[];
  generating: boolean;
  modelStatus: ModelStatus;
  loadingModel: boolean;
  error: string | null;
}

type Action =
  | { type: 'open'; open: boolean }
  | { type: 'msg/add'; msg: AssistantMessage }
  | { type: 'msg/patchLastAssistant'; patch: Partial<AssistantMessage> }
  | { type: 'msg/clear' }
  | { type: 'gen/set'; generating: boolean }
  | { type: 'model/status'; status: ModelStatus }
  | { type: 'model/loading'; loading: boolean }
  | { type: 'error'; message: string | null };

const initial: State = {
  open: false,
  messages: [],
  generating: false,
  modelStatus: { kind: 'absent' },
  loadingModel: false,
  error: null,
};

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'open':
      return { ...s, open: a.open };
    case 'msg/add':
      return { ...s, messages: [...s.messages, a.msg] };
    case 'msg/patchLastAssistant': {
      const idx = [...s.messages].reverse().findIndex((m) => m.role === 'assistant');
      if (idx === -1) return s;
      const realIdx = s.messages.length - 1 - idx;
      const next = s.messages.slice();
      const current = next[realIdx];
      if (!current) return s;
      next[realIdx] = { ...current, ...a.patch };
      return { ...s, messages: next };
    }
    case 'msg/clear':
      return { ...s, messages: [], error: null };
    case 'gen/set':
      return { ...s, generating: a.generating };
    case 'model/status':
      return { ...s, modelStatus: a.status };
    case 'model/loading':
      return { ...s, loadingModel: a.loading };
    case 'error':
      return { ...s, error: a.message };
    default:
      return s;
  }
}

interface AssistantContextValue {
  state: State;
  openSheet: () => void;
  closeSheet: () => void;
  refreshModelStatus: () => Promise<void>;
  startDownload: () => Promise<void>;
  ensureLoaded: () => Promise<boolean>;
  run: (preset: AssistantPreset | 'freeform', page: ExtractedPage | null, userText: string) => Promise<void>;
  stop: () => void;
  clearMessages: () => void;
}

const Ctx = createContext<AssistantContextValue | null>(null);

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const abortRef = useRef<AbortController | null>(null);

  const refreshModelStatus = useCallback(async () => {
    const status = await modelStatus(DEFAULT_MODEL);
    dispatch({ type: 'model/status', status });
  }, []);

  useEffect(() => {
    void refreshModelStatus();
  }, [refreshModelStatus]);

  const startDownload = useCallback(async () => {
    dispatch({ type: 'error', message: null });
    const final = await downloadModel(DEFAULT_MODEL, (status) => {
      dispatch({ type: 'model/status', status });
    });
    if (final.kind === 'error') dispatch({ type: 'error', message: final.message });
  }, []);

  const ensureLoaded = useCallback(async (): Promise<boolean> => {
    const status = await modelStatus(DEFAULT_MODEL);
    dispatch({ type: 'model/status', status });
    if (status.kind !== 'ready') {
      dispatch({ type: 'error', message: 'Model is not downloaded yet.' });
      return false;
    }
    if (LlmService.currentModelPath() === status.localPath) return true;
    dispatch({ type: 'model/loading', loading: true });
    try {
      await LlmService.load(status.localPath);
      return true;
    } catch (err) {
      dispatch({ type: 'error', message: `Failed to load model: ${(err as Error).message}` });
      return false;
    } finally {
      dispatch({ type: 'model/loading', loading: false });
    }
  }, []);

  const run = useCallback(
    async (preset: AssistantPreset | 'freeform', page: ExtractedPage | null, userText: string) => {
      if (state.generating) return;
      const ok = await ensureLoaded();
      if (!ok) return;

      const { system, user } = buildPrompt(preset, page, userText);

      const userMsg: AssistantMessage = {
        id: uid(),
        role: 'user',
        content: userText || labelForPreset(preset),
        createdAt: Date.now(),
      };
      const pendingAssistant: AssistantMessage = {
        id: uid(),
        role: 'assistant',
        content: '',
        pending: true,
        createdAt: Date.now(),
      };
      dispatch({ type: 'msg/add', msg: userMsg });
      dispatch({ type: 'msg/add', msg: pendingAssistant });
      dispatch({ type: 'gen/set', generating: true });

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      // Buffer tokens and flush at ~16 ms cadence to keep UI smooth.
      let buf = '';
      let scheduled = false;
      const flush = () => {
        if (!buf) {
          scheduled = false;
          return;
        }
        const chunk = buf;
        buf = '';
        scheduled = false;
        dispatch({
          type: 'msg/patchLastAssistant',
          patch: { content: (pendingAssistant.content += chunk) },
        });
      };

      try {
        await LlmService.generate({
          systemPrompt: system,
          userPrompt: user,
          onToken: (tok) => {
            buf += tok;
            if (!scheduled) {
              scheduled = true;
              setTimeout(flush, 16);
            }
          },
          signal: ctrl.signal,
        });
        flush();
        dispatch({ type: 'msg/patchLastAssistant', patch: { pending: false } });
      } catch (err) {
        dispatch({
          type: 'msg/patchLastAssistant',
          patch: { content: `${pendingAssistant.content}\n\n[error: ${(err as Error).message}]`, pending: false },
        });
      } finally {
        abortRef.current = null;
        dispatch({ type: 'gen/set', generating: false });
      }
    },
    [ensureLoaded, state.generating],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const value = useMemo<AssistantContextValue>(
    () => ({
      state,
      openSheet: () => dispatch({ type: 'open', open: true }),
      closeSheet: () => dispatch({ type: 'open', open: false }),
      refreshModelStatus,
      startDownload,
      ensureLoaded,
      run,
      stop,
      clearMessages: () => dispatch({ type: 'msg/clear' }),
    }),
    [state, refreshModelStatus, startDownload, ensureLoaded, run, stop],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAssistant(): AssistantContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAssistant must be inside AssistantProvider');
  return ctx;
}

function labelForPreset(preset: AssistantPreset | 'freeform'): string {
  switch (preset) {
    case 'summarize':
      return 'Summarize this page';
    case 'explain':
      return 'Explain this page';
    case 'qa':
      return 'Ask a question about this page';
    case 'translate':
      return 'Translate this page';
    default:
      return '(message)';
  }
}
