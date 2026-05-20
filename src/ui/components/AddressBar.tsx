import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { DEFAULT_SEARCH_ENGINE } from '@/app/constants';
import { useWebViewHost } from '@/browser/WebViewHost';
import { useBrowser } from '@/state/BrowserContext';
import { normalizeUrlOrSearch } from '@/utils/helpers';

export function AddressBar({ onOpenAssistant, onOpenMenu }: { onOpenAssistant: () => void; onOpenMenu: () => void }) {
  const { activeTab, navigateActiveTab } = useBrowser();
  const host = useWebViewHost();
  const [draft, setDraft] = useState<string>('');
  const [focused, setFocused] = useState(false);

  const display = focused ? draft : activeTab?.url ?? '';

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => activeTab && host.goBack(activeTab.id)}
        disabled={!activeTab?.canGoBack}
        style={[styles.btn, !activeTab?.canGoBack && styles.btnDisabled]}
      >
        <Text style={styles.btnTxt}>‹</Text>
      </Pressable>
      <Pressable
        onPress={() => activeTab && host.reload(activeTab.id)}
        style={styles.btn}
      >
        <Text style={styles.btnTxt}>↻</Text>
      </Pressable>

      <TextInput
        value={display}
        onChangeText={setDraft}
        onFocus={() => {
          setDraft(activeTab?.url ?? '');
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onSubmitEditing={() => {
          const url = normalizeUrlOrSearch(draft, DEFAULT_SEARCH_ENGINE.searchUrl);
          if (url) navigateActiveTab(url);
          setFocused(false);
        }}
        placeholder="Search or enter URL"
        placeholderTextColor="#6e7787"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        selectTextOnFocus
        style={styles.input}
        returnKeyType="go"
      />

      <Pressable onPress={onOpenAssistant} style={[styles.btn, styles.btnPrimary]}>
        <Text style={styles.btnTxt}>✦</Text>
      </Pressable>
      <Pressable onPress={onOpenMenu} style={styles.btn}>
        <Text style={styles.btnTxt}>⋯</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
    backgroundColor: '#0b0d12',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#1c2230',
  },
  btn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#161b25',
  },
  btnPrimary: { backgroundColor: '#3b5bff' },
  btnDisabled: { opacity: 0.35 },
  btnTxt: { color: '#e8ecf3', fontSize: 18 },
  input: {
    flex: 1,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#161b25',
    color: '#e8ecf3',
  },
});
