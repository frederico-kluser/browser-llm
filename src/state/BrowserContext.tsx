import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';

import { DEFAULT_NEW_TAB_URL, STORAGE_KEYS } from '@/app/constants';
import type { Bookmark, HistoryEntry, Tab, TabId } from '@/app/types';
import { uid } from '@/utils/helpers';

interface State {
  tabs: Tab[];
  activeTabId: TabId | null;
  bookmarks: Bookmark[];
  history: HistoryEntry[];
  hydrated: boolean;
}

type Action =
  | { type: 'hydrate'; payload: Partial<State> }
  | { type: 'tab/new'; incognito?: boolean; url?: string }
  | { type: 'tab/close'; id: TabId }
  | { type: 'tab/activate'; id: TabId }
  | { type: 'tab/update'; id: TabId; patch: Partial<Tab> }
  | { type: 'history/push'; entry: HistoryEntry }
  | { type: 'history/clear' }
  | { type: 'bookmarks/add'; entry: Bookmark }
  | { type: 'bookmarks/remove'; url: string };

function makeTab(url = DEFAULT_NEW_TAB_URL, incognito = false): Tab {
  return {
    id: uid(),
    url,
    title: '',
    loading: false,
    canGoBack: false,
    canGoForward: false,
    incognito,
  };
}

const initial: State = { tabs: [], activeTabId: null, bookmarks: [], history: [], hydrated: false };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate': {
      const next = { ...state, ...action.payload, hydrated: true };
      if (next.tabs.length === 0) {
        const t = makeTab();
        next.tabs = [t];
        next.activeTabId = t.id;
      } else if (!next.activeTabId) {
        next.activeTabId = next.tabs[0]?.id ?? null;
      }
      return next;
    }
    case 'tab/new': {
      const t = makeTab(action.url, action.incognito);
      return { ...state, tabs: [...state.tabs, t], activeTabId: t.id };
    }
    case 'tab/close': {
      const tabs = state.tabs.filter((t) => t.id !== action.id);
      let active = state.activeTabId;
      if (active === action.id) active = tabs.length ? (tabs[tabs.length - 1]?.id ?? null) : null;
      if (tabs.length === 0) {
        const t = makeTab();
        return { ...state, tabs: [t], activeTabId: t.id };
      }
      return { ...state, tabs, activeTabId: active };
    }
    case 'tab/activate':
      return { ...state, activeTabId: action.id };
    case 'tab/update': {
      const tabs = state.tabs.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t));
      return { ...state, tabs };
    }
    case 'history/push': {
      const filtered = state.history.filter((h) => h.url !== action.entry.url);
      const next = [action.entry, ...filtered].slice(0, 500);
      return { ...state, history: next };
    }
    case 'history/clear':
      return { ...state, history: [] };
    case 'bookmarks/add': {
      if (state.bookmarks.some((b) => b.url === action.entry.url)) return state;
      return { ...state, bookmarks: [action.entry, ...state.bookmarks] };
    }
    case 'bookmarks/remove':
      return { ...state, bookmarks: state.bookmarks.filter((b) => b.url !== action.url) };
    default:
      return state;
  }
}

interface BrowserContextValue {
  state: State;
  activeTab: Tab | null;
  newTab: (url?: string, incognito?: boolean) => void;
  closeTab: (id: TabId) => void;
  activateTab: (id: TabId) => void;
  updateTab: (id: TabId, patch: Partial<Tab>) => void;
  navigateActiveTab: (url: string) => void;
  pushHistory: (entry: HistoryEntry) => void;
  clearHistory: () => void;
  addBookmark: (entry: Bookmark) => void;
  removeBookmark: (url: string) => void;
}

const BrowserCtx = createContext<BrowserContextValue | null>(null);

export function BrowserProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);

  // Hydrate from storage on mount.
  useEffect(() => {
    (async () => {
      const [bk, hist] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.bookmarks),
        AsyncStorage.getItem(STORAGE_KEYS.history),
      ]);
      dispatch({
        type: 'hydrate',
        payload: {
          bookmarks: bk ? JSON.parse(bk) : [],
          history: hist ? JSON.parse(hist) : [],
        },
      });
    })();
  }, []);

  // Persist bookmarks/history on change (only after hydrate to avoid stomping).
  useEffect(() => {
    if (!state.hydrated) return;
    void AsyncStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(state.bookmarks));
  }, [state.bookmarks, state.hydrated]);
  useEffect(() => {
    if (!state.hydrated) return;
    void AsyncStorage.setItem(STORAGE_KEYS.history, JSON.stringify(state.history));
  }, [state.history, state.hydrated]);

  const activeTab = useMemo(
    () => state.tabs.find((t) => t.id === state.activeTabId) ?? null,
    [state.tabs, state.activeTabId],
  );

  const value = useMemo<BrowserContextValue>(
    () => ({
      state,
      activeTab,
      newTab: (url, incognito) => dispatch({ type: 'tab/new', url, incognito }),
      closeTab: (id) => dispatch({ type: 'tab/close', id }),
      activateTab: (id) => dispatch({ type: 'tab/activate', id }),
      updateTab: (id, patch) => dispatch({ type: 'tab/update', id, patch }),
      navigateActiveTab: (url) => {
        if (!activeTab) return;
        dispatch({ type: 'tab/update', id: activeTab.id, patch: { url, loading: true } });
      },
      pushHistory: (entry) => dispatch({ type: 'history/push', entry }),
      clearHistory: () => dispatch({ type: 'history/clear' }),
      addBookmark: (entry) => dispatch({ type: 'bookmarks/add', entry }),
      removeBookmark: (url) => dispatch({ type: 'bookmarks/remove', url }),
    }),
    [state, activeTab],
  );

  return <BrowserCtx.Provider value={value}>{children}</BrowserCtx.Provider>;
}

export function useBrowser(): BrowserContextValue {
  const ctx = useContext(BrowserCtx);
  if (!ctx) throw new Error('useBrowser must be used inside BrowserProvider');
  return ctx;
}

// Helper kept here to avoid an extra util import in callers.
export const _internal_makeTab = makeTab;
