export type TabId = string;

export interface Tab {
  id: TabId;
  url: string;
  title: string;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  incognito: boolean;
}

export interface HistoryEntry {
  url: string;
  title: string;
  visitedAt: number;
}

export interface Bookmark {
  url: string;
  title: string;
  addedAt: number;
}

export interface ExtractedPage {
  url: string;
  title: string;
  textContent: string;
  byline?: string;
  excerpt?: string;
}

export type AssistantRole = 'user' | 'assistant' | 'system';

export interface AssistantMessage {
  id: string;
  role: AssistantRole;
  content: string;
  pending?: boolean;
  createdAt: number;
}

export type AssistantPreset = 'summarize' | 'explain' | 'qa' | 'translate';

export interface ModelDescriptor {
  id: string;
  displayName: string;
  filename: string;
  url: string;
  sha256: string;
  sizeBytes: number;
  license: string;
  contextLength: number;
  recommendedRamMb: number;
  paramsBillions: number;
}

export type ModelStatus =
  | { kind: 'absent' }
  | { kind: 'downloading'; receivedBytes: number; totalBytes: number }
  | { kind: 'verifying' }
  | { kind: 'ready'; localPath: string }
  | { kind: 'corrupt' }
  | { kind: 'error'; message: string };
