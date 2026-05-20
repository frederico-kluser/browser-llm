export const DEFAULT_SEARCH_ENGINE = {
  id: 'duckduckgo',
  name: 'DuckDuckGo',
  searchUrl: (q: string) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
};

export const SEARCH_ENGINES = [
  DEFAULT_SEARCH_ENGINE,
  { id: 'google', name: 'Google', searchUrl: (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}` },
  { id: 'bing', name: 'Bing', searchUrl: (q: string) => `https://www.bing.com/search?q=${encodeURIComponent(q)}` },
  { id: 'brave', name: 'Brave', searchUrl: (q: string) => `https://search.brave.com/search?q=${encodeURIComponent(q)}` },
];

export const DEFAULT_NEW_TAB_URL = 'https://duckduckgo.com/';

export const LLM_CONTEXT_TOKENS = 4096;

// Approximate char-to-token ratio used to truncate page text without a tokenizer.
export const CHARS_PER_TOKEN_ESTIMATE = 4;

// Budget for page text (leave room for system prompt + completion).
export const PAGE_TEXT_TOKEN_BUDGET = 2400;

export const MAX_PAGE_TEXT_CHARS = PAGE_TEXT_TOKEN_BUDGET * CHARS_PER_TOKEN_ESTIMATE;

export const STORAGE_KEYS = {
  bookmarks: '@browser-llm/bookmarks',
  history: '@browser-llm/history',
  settings: '@browser-llm/settings',
  activeModel: '@browser-llm/active-model',
} as const;
