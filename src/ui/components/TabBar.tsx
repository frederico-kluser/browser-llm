import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useBrowser } from '@/state/BrowserContext';

export function TabBar({ onNewTab }: { onNewTab: () => void }) {
  const { state, activateTab, closeTab } = useBrowser();
  return (
    <View style={styles.bar}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {state.tabs.map((tab) => {
          const active = tab.id === state.activeTabId;
          const label = tab.title?.trim() || hostname(tab.url) || 'New tab';
          return (
            <Pressable
              key={tab.id}
              onPress={() => activateTab(tab.id)}
              style={[styles.tab, active && styles.tabActive, tab.incognito && styles.incognito]}
            >
              <Text numberOfLines={1} style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.incognito ? '🕶 ' : ''}
                {label}
              </Text>
              <Pressable onPress={() => closeTab(tab.id)} hitSlop={8}>
                <Text style={styles.close}>×</Text>
              </Pressable>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable onPress={onNewTab} style={styles.newBtn}>
        <Text style={styles.newTxt}>+</Text>
      </Pressable>
    </View>
  );
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: '#0b0d12',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#1c2230',
  },
  scroll: { gap: 6, alignItems: 'center' },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#161b25',
    maxWidth: 180,
  },
  tabActive: { backgroundColor: '#22304a' },
  incognito: { borderWidth: 1, borderColor: '#3b5bff' },
  tabText: { color: '#aab3c1', fontSize: 13, maxWidth: 140 },
  tabTextActive: { color: '#e8ecf3', fontWeight: '600' },
  close: { color: '#aab3c1', fontSize: 16, paddingHorizontal: 2 },
  newBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#161b25',
    marginLeft: 6,
  },
  newTxt: { color: '#e8ecf3', fontSize: 20, lineHeight: 22 },
});
