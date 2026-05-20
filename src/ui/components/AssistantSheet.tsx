import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { AssistantPreset, ExtractedPage } from '@/app/types';
import { useWebViewHost } from '@/browser/WebViewHost';
import { DEFAULT_MODEL } from '@/llm/modelCatalog';
import { useAssistant } from '@/state/AssistantContext';
import { useBrowser } from '@/state/BrowserContext';
import { formatBytes } from '@/utils/helpers';

export function AssistantSheet() {
  const { state, closeSheet, run, stop, clearMessages, startDownload, refreshModelStatus } = useAssistant();
  const { activeTab } = useBrowser();
  const host = useWebViewHost();
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (state.open) void refreshModelStatus();
  }, [state.open, refreshModelStatus]);

  const grabPage = useCallback(async (): Promise<ExtractedPage | null> => {
    if (!activeTab) return null;
    try {
      return await host.requestExtract(activeTab.id);
    } catch {
      return null;
    }
  }, [activeTab, host]);

  const handlePreset = useCallback(
    async (preset: AssistantPreset) => {
      const page = await grabPage();
      await run(preset, page, '');
    },
    [grabPage, run],
  );

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    const page = await grabPage();
    await run('qa', page, text);
  }, [input, grabPage, run]);

  const modelHeader = useMemo(() => renderModelHeader(state.modelStatus, startDownload), [state.modelStatus, startDownload]);

  return (
    <Modal visible={state.open} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeSheet}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>Assistant</Text>
          <View style={styles.headerActions}>
            <Pressable onPress={clearMessages} style={styles.headerBtn}>
              <Text style={styles.headerBtnTxt}>Clear</Text>
            </Pressable>
            <Pressable onPress={closeSheet} style={styles.headerBtn}>
              <Text style={styles.headerBtnTxt}>Close</Text>
            </Pressable>
          </View>
        </View>

        {modelHeader}

        <View style={styles.presets}>
          <PresetButton label="Summarize" onPress={() => handlePreset('summarize')} disabled={state.generating} />
          <PresetButton label="Explain" onPress={() => handlePreset('explain')} disabled={state.generating} />
          <PresetButton label="Translate" onPress={() => handlePreset('translate')} disabled={state.generating} />
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.messages}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {state.messages.length === 0 && (
            <Text style={styles.placeholder}>
              Ask anything about the page you're viewing. Everything runs on your device.
            </Text>
          )}
          {state.messages.map((m) => (
            <View key={m.id} style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleAi]}>
              <Text style={styles.bubbleText}>{m.content || (m.pending ? '…' : '')}</Text>
            </View>
          ))}
          {state.loadingModel && (
            <View style={styles.loading}>
              <ActivityIndicator color="#3b5bff" />
              <Text style={styles.loadingTxt}>Loading model…</Text>
            </View>
          )}
          {state.error && <Text style={styles.error}>{state.error}</Text>}
        </ScrollView>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.composer}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about this page…"
              placeholderTextColor="#6e7787"
              multiline
              style={styles.composerInput}
            />
            {state.generating ? (
              <Pressable onPress={stop} style={[styles.sendBtn, styles.stopBtn]}>
                <Text style={styles.sendTxt}>Stop</Text>
              </Pressable>
            ) : (
              <Pressable onPress={handleSend} style={styles.sendBtn}>
                <Text style={styles.sendTxt}>Send</Text>
              </Pressable>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function PresetButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.preset, disabled && styles.presetDisabled]}>
      <Text style={styles.presetTxt}>{label}</Text>
    </Pressable>
  );
}

function renderModelHeader(
  status: ReturnType<typeof useAssistant>['state']['modelStatus'],
  startDownload: () => void,
) {
  if (status.kind === 'ready') {
    return (
      <View style={styles.modelBar}>
        <Text style={styles.modelTxt}>
          ✓ {DEFAULT_MODEL.displayName} ready
        </Text>
      </View>
    );
  }
  if (status.kind === 'downloading') {
    const pct = status.totalBytes ? Math.round((status.receivedBytes / status.totalBytes) * 100) : 0;
    return (
      <View style={styles.modelBar}>
        <Text style={styles.modelTxt}>
          Downloading {DEFAULT_MODEL.displayName} — {pct}% ({formatBytes(status.receivedBytes)} /{' '}
          {formatBytes(status.totalBytes || DEFAULT_MODEL.sizeBytes)})
        </Text>
      </View>
    );
  }
  if (status.kind === 'verifying') {
    return (
      <View style={styles.modelBar}>
        <Text style={styles.modelTxt}>Verifying model integrity…</Text>
      </View>
    );
  }
  if (status.kind === 'corrupt') {
    return (
      <View style={styles.modelBar}>
        <Text style={styles.modelTxt}>Model file corrupt. </Text>
        <Pressable onPress={startDownload} style={styles.modelBtn}>
          <Text style={styles.modelBtnTxt}>Re-download</Text>
        </Pressable>
      </View>
    );
  }
  if (status.kind === 'error') {
    return (
      <View style={styles.modelBar}>
        <Text style={styles.modelTxt}>Download failed: {status.message}. </Text>
        <Pressable onPress={startDownload} style={styles.modelBtn}>
          <Text style={styles.modelBtnTxt}>Retry</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={styles.modelBar}>
      <Text style={styles.modelTxt}>
        {DEFAULT_MODEL.displayName} ({formatBytes(DEFAULT_MODEL.sizeBytes)}, {DEFAULT_MODEL.license})
      </Text>
      <Pressable onPress={startDownload} style={styles.modelBtn}>
        <Text style={styles.modelBtnTxt}>Download</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b0d12' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1c2230',
  },
  title: { color: '#e8ecf3', fontSize: 18, fontWeight: '700' },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerBtn: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#161b25', borderRadius: 6 },
  headerBtnTxt: { color: '#aab3c1', fontSize: 13 },
  modelBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#10141c',
    flexWrap: 'wrap',
  },
  modelTxt: { color: '#aab3c1', fontSize: 12, flex: 1 },
  modelBtn: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#3b5bff', borderRadius: 6 },
  modelBtnTxt: { color: '#fff', fontSize: 13, fontWeight: '600' },
  presets: { flexDirection: 'row', gap: 8, padding: 12, flexWrap: 'wrap' },
  preset: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#161b25', borderRadius: 16 },
  presetDisabled: { opacity: 0.4 },
  presetTxt: { color: '#e8ecf3', fontSize: 13 },
  messages: { flex: 1 },
  messagesContent: { padding: 12, gap: 8 },
  placeholder: { color: '#6e7787', fontStyle: 'italic', textAlign: 'center', marginTop: 24 },
  bubble: { padding: 12, borderRadius: 12, maxWidth: '92%' },
  bubbleUser: { alignSelf: 'flex-end', backgroundColor: '#22304a' },
  bubbleAi: { alignSelf: 'flex-start', backgroundColor: '#161b25' },
  bubbleText: { color: '#e8ecf3', fontSize: 14, lineHeight: 20 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8 },
  loadingTxt: { color: '#aab3c1' },
  error: { color: '#ff7676', padding: 8 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#1c2230',
  },
  composerInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#161b25',
    borderRadius: 8,
    color: '#e8ecf3',
  },
  sendBtn: { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#3b5bff', borderRadius: 8 },
  stopBtn: { backgroundColor: '#a83232' },
  sendTxt: { color: '#fff', fontWeight: '600' },
});
