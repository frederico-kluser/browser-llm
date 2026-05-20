import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WebViewHost } from '@/browser/WebViewHost';
import { useAssistant } from '@/state/AssistantContext';
import { useBrowser } from '@/state/BrowserContext';
import { AboutSheet } from '@/ui/components/AboutSheet';
import { AddressBar } from '@/ui/components/AddressBar';
import { AssistantSheet } from '@/ui/components/AssistantSheet';
import { MenuSheet } from '@/ui/components/MenuSheet';
import { TabBar } from '@/ui/components/TabBar';
import { SettingsScreen } from '@/ui/screens/SettingsScreen';
import { installMemoryGuard } from '@/utils/memoryGuard';

export function RootScreen() {
  const { newTab } = useBrowser();
  const { openSheet } = useAssistant();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    const off = installMemoryGuard();
    return off;
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <AddressBar onOpenAssistant={openSheet} onOpenMenu={() => setMenuOpen(true)} />
      </View>
      <View style={styles.center}>
        <WebViewHost />
      </View>
      <View style={styles.bottom}>
        <TabBar onNewTab={() => newTab()} />
      </View>

      <AssistantSheet />
      <MenuSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenSettings={() => {
          setMenuOpen(false);
          setSettingsOpen(true);
        }}
        onOpenAbout={() => {
          setMenuOpen(false);
          setAboutOpen(true);
        }}
      />
      <SettingsScreen visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AboutSheet visible={aboutOpen} onClose={() => setAboutOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b0d12' },
  top: { backgroundColor: '#0b0d12' },
  center: { flex: 1, backgroundColor: '#0b0d12' },
  bottom: { backgroundColor: '#0b0d12' },
});
