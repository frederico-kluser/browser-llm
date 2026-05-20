import { createContext, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';

import type { ExtractedPage, HistoryEntry, TabId } from '@/app/types';
import { READABILITY_INJECTION } from '@/browser/readability';
import { useBrowser } from '@/state/BrowserContext';

type PendingResolver = {
  resolve: (page: ExtractedPage) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

interface WebViewHostApi {
  requestExtract: (tabId: TabId) => Promise<ExtractedPage>;
  goBack: (tabId: TabId) => void;
  goForward: (tabId: TabId) => void;
  reload: (tabId: TabId) => void;
}

const HostCtx = createContext<WebViewHostApi | null>(null);

export function useWebViewHost(): WebViewHostApi {
  const ctx = useContext(HostCtx);
  if (!ctx) throw new Error('useWebViewHost must be inside WebViewHost');
  return ctx;
}

export function WebViewHost({ children }: { children?: ReactNode }) {
  const { state, activeTab, updateTab, pushHistory } = useBrowser();
  const refs = useRef<Map<TabId, WebView | null>>(new Map());
  const pending = useRef<Map<TabId, PendingResolver>>(new Map());

  const onMessage = useCallback(
    (tabId: TabId) => (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data?.type === 'extract' && data.payload) {
          const p = pending.current.get(tabId);
          if (p) {
            clearTimeout(p.timer);
            pending.current.delete(tabId);
            p.resolve(data.payload as ExtractedPage);
          }
        } else if (data?.type === 'extract_error') {
          const p = pending.current.get(tabId);
          if (p) {
            clearTimeout(p.timer);
            pending.current.delete(tabId);
            p.reject(new Error(data.message ?? 'extract error'));
          }
        }
      } catch {
        // ignore non-JSON messages from arbitrary pages
      }
    },
    [],
  );

  const requestExtract = useCallback((tabId: TabId): Promise<ExtractedPage> => {
    const wv = refs.current.get(tabId);
    if (!wv) return Promise.reject(new Error('Tab WebView not mounted'));
    // Cancel any prior pending request for this tab.
    const prev = pending.current.get(tabId);
    if (prev) {
      clearTimeout(prev.timer);
      prev.reject(new Error('Superseded'));
      pending.current.delete(tabId);
    }
    return new Promise<ExtractedPage>((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.current.delete(tabId);
        reject(new Error('Timed out extracting page text'));
      }, 4000);
      pending.current.set(tabId, { resolve, reject, timer });
      wv.injectJavaScript('window.__BLLM_extract && window.__BLLM_extract(); true;');
    });
  }, []);

  const goBack = useCallback((tabId: TabId) => {
    refs.current.get(tabId)?.goBack();
  }, []);
  const goForward = useCallback((tabId: TabId) => {
    refs.current.get(tabId)?.goForward();
  }, []);
  const reload = useCallback((tabId: TabId) => {
    refs.current.get(tabId)?.reload();
  }, []);

  const api = useMemo<WebViewHostApi>(
    () => ({ requestExtract, goBack, goForward, reload }),
    [requestExtract, goBack, goForward, reload],
  );

  return (
    <HostCtx.Provider value={api}>
      <View style={styles.container}>
        {state.tabs.map((tab) => {
          const isActive = activeTab?.id === tab.id;
          return (
            <View
              key={tab.id}
              pointerEvents={isActive ? 'auto' : 'none'}
              style={[StyleSheet.absoluteFill, !isActive && styles.hidden]}
            >
              <WebView
                ref={(r) => {
                  refs.current.set(tab.id, r);
                }}
                source={{ uri: tab.url }}
                originWhitelist={['*']}
                injectedJavaScriptBeforeContentLoaded={READABILITY_INJECTION}
                onMessage={onMessage(tab.id)}
                allowsBackForwardNavigationGestures
                javaScriptEnabled
                domStorageEnabled
                thirdPartyCookiesEnabled={!tab.incognito}
                incognito={tab.incognito}
                onLoadStart={() => updateTab(tab.id, { loading: true })}
                onLoadEnd={() => updateTab(tab.id, { loading: false })}
                onNavigationStateChange={(nav) => {
                  updateTab(tab.id, {
                    url: nav.url,
                    title: nav.title || tab.title,
                    canGoBack: nav.canGoBack,
                    canGoForward: nav.canGoForward,
                    loading: nav.loading,
                  });
                  if (!tab.incognito && nav.url && !nav.loading) {
                    const entry: HistoryEntry = {
                      url: nav.url,
                      title: nav.title || nav.url,
                      visitedAt: Date.now(),
                    };
                    pushHistory(entry);
                  }
                }}
              />
            </View>
          );
        })}
      </View>
      {children}
    </HostCtx.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b0d12' },
  hidden: { opacity: 0 },
});
