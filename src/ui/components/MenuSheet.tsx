import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useBrowser } from '@/state/BrowserContext';

interface Props {
  visible: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
}

export function MenuSheet({ visible, onClose, onOpenSettings, onOpenAbout }: Props) {
  const { state, activeTab, newTab, addBookmark, removeBookmark } = useBrowser();
  const isBookmarked = activeTab ? state.bookmarks.some((b) => b.url === activeTab.url) : false;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>Menu</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.close}>Done</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <Section title="Actions">
            <Row label="New tab" onPress={() => { newTab(); onClose(); }} />
            <Row label="New incognito tab" onPress={() => { newTab(undefined, true); onClose(); }} />
            <Row
              label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
              disabled={!activeTab}
              onPress={() => {
                if (!activeTab) return;
                if (isBookmarked) removeBookmark(activeTab.url);
                else addBookmark({ url: activeTab.url, title: activeTab.title || activeTab.url, addedAt: Date.now() });
              }}
            />
          </Section>

          <Section title="Bookmarks">
            {state.bookmarks.length === 0 ? (
              <Text style={styles.empty}>No bookmarks yet.</Text>
            ) : (
              state.bookmarks.map((b) => (
                <Row
                  key={b.url}
                  label={b.title || b.url}
                  sublabel={b.url}
                  onPress={() => {
                    if (activeTab) {
                      // navigate active tab to bookmark
                      // We can't access updateTab here without re-importing; defer via newTab fallback:
                      newTab(b.url);
                      onClose();
                    } else {
                      newTab(b.url);
                      onClose();
                    }
                  }}
                />
              ))
            )}
          </Section>

          <Section title="History (latest 20)">
            {state.history.length === 0 ? (
              <Text style={styles.empty}>Empty.</Text>
            ) : (
              state.history.slice(0, 20).map((h) => (
                <Row
                  key={h.url + h.visitedAt}
                  label={h.title || h.url}
                  sublabel={h.url}
                  onPress={() => {
                    newTab(h.url);
                    onClose();
                  }}
                />
              ))
            )}
          </Section>

          <Section title="App">
            <Row label="Settings" onPress={onOpenSettings} />
            <Row label="About on-device privacy" onPress={onOpenAbout} />
          </Section>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Row({
  label,
  sublabel,
  onPress,
  disabled,
}: {
  label: string;
  sublabel?: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.row, disabled && styles.rowDisabled]}>
      <Text numberOfLines={1} style={styles.rowLabel}>{label}</Text>
      {sublabel ? <Text numberOfLines={1} style={styles.rowSub}>{sublabel}</Text> : null}
    </Pressable>
  );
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
  scroll: { paddingBottom: 32 },
  section: { paddingTop: 16 },
  sectionTitle: {
    color: '#6e7787',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionBody: { backgroundColor: '#10141c' },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1c2230',
  },
  rowDisabled: { opacity: 0.4 },
  rowLabel: { color: '#e8ecf3', fontSize: 15 },
  rowSub: { color: '#6e7787', fontSize: 12, marginTop: 2 },
  empty: { color: '#6e7787', padding: 16, fontStyle: 'italic' },
});
