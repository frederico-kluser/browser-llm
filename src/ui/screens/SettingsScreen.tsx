import { useCallback } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { deleteModel, modelStatus } from '@/llm/downloader';
import { DEFAULT_MODEL } from '@/llm/modelCatalog';
import { useAssistant } from '@/state/AssistantContext';
import { useBrowser } from '@/state/BrowserContext';
import { formatBytes } from '@/utils/helpers';

export function SettingsScreen({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, clearHistory } = useBrowser();
  const { state: aState, refreshModelStatus } = useAssistant();

  const onDeleteModel = useCallback(() => {
    Alert.alert(
      'Delete model?',
      `${DEFAULT_MODEL.displayName} (~${formatBytes(DEFAULT_MODEL.sizeBytes)}) will be removed. You can re-download it later.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteModel(DEFAULT_MODEL);
            await refreshModelStatus();
          },
        },
      ],
    );
  }, [refreshModelStatus]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.close}>Done</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.section}>Model</Text>
          <View style={styles.card}>
            <Text style={styles.label}>{DEFAULT_MODEL.displayName}</Text>
            <Text style={styles.sub}>
              {DEFAULT_MODEL.license} · {formatBytes(DEFAULT_MODEL.sizeBytes)} · context{' '}
              {DEFAULT_MODEL.contextLength}
            </Text>
            <Text style={styles.sub}>Status: {modelStatusLabel(aState.modelStatus.kind)}</Text>
            {aState.modelStatus.kind === 'ready' && (
              <Pressable onPress={onDeleteModel} style={[styles.btn, styles.btnDanger]}>
                <Text style={styles.btnTxt}>Delete model</Text>
              </Pressable>
            )}
          </View>

          <Text style={styles.section}>Privacy</Text>
          <View style={styles.card}>
            <Text style={styles.label}>{state.history.length} history entries stored</Text>
            <Pressable
              onPress={() => {
                Alert.alert('Clear history?', 'This cannot be undone.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: () => clearHistory() },
                ]);
              }}
              style={styles.btn}
            >
              <Text style={styles.btnTxt}>Clear browsing history</Text>
            </Pressable>
          </View>

          <Text style={styles.section}>About</Text>
          <View style={styles.card}>
            <Text style={styles.sub}>Browser LLM v0.0.1 · Apache-2.0</Text>
            <Text style={styles.sub}>github.com/frederico-kluser/browser-llm</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function modelStatusLabel(kind: string): string {
  switch (kind) {
    case 'absent':
      return 'Not downloaded';
    case 'downloading':
      return 'Downloading…';
    case 'verifying':
      return 'Verifying…';
    case 'ready':
      return 'Ready';
    case 'corrupt':
      return 'Corrupt — re-download required';
    case 'error':
      return 'Error';
    default:
      return kind;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b0d12' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1c2230',
  },
  title: { color: '#e8ecf3', fontSize: 18, fontWeight: '700' },
  close: { color: '#3b5bff', fontWeight: '600' },
  scroll: { padding: 16, gap: 12, paddingBottom: 32 },
  section: {
    color: '#6e7787',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 8,
  },
  card: { backgroundColor: '#10141c', padding: 12, borderRadius: 10, gap: 6 },
  label: { color: '#e8ecf3', fontSize: 15, fontWeight: '600' },
  sub: { color: '#aab3c1', fontSize: 13 },
  btn: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#22304a', borderRadius: 8, alignSelf: 'flex-start' },
  btnDanger: { backgroundColor: '#5a1f1f' },
  btnTxt: { color: '#e8ecf3', fontWeight: '600' },
});
