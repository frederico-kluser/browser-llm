import { AppState, NativeEventEmitter, NativeModules, Platform, type NativeEventSubscription } from 'react-native';

import { LlmService } from '@/llm/LlmService';

/**
 * Subscribes to OS low-memory signals and unloads the LLM context to free RAM.
 * Re-load happens lazily on the next prompt via AssistantContext.
 */
export function installMemoryGuard(): () => void {
  const subs: Array<() => void> = [];

  // Cross-platform: AppState 'background' is a safe time to release.
  const appStateSub: NativeEventSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'background') {
      void LlmService.unload();
    }
  });
  subs.push(() => appStateSub.remove());

  if (Platform.OS === 'ios') {
    // iOS sends UIApplicationDidReceiveMemoryWarningNotification via the
    // bridge under the event name 'memoryWarning' on the AppState emitter
    // in recent RN versions. We bind defensively.
    try {
      const emitter = new NativeEventEmitter(NativeModules.AppState ?? undefined);
      const sub = emitter.addListener('memoryWarning', () => {
        void LlmService.unload();
      });
      subs.push(() => sub.remove());
    } catch {
      // ignore — AppState 'background' fallback above still applies.
    }
  }

  return () => {
    for (const off of subs) off();
  };
}
