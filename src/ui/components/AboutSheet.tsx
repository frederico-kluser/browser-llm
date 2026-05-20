import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DEFAULT_MODEL } from '@/llm/modelCatalog';
import { formatBytes } from '@/utils/helpers';

export function AboutSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>About on-device privacy</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.close}>Done</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.h2}>What stays on your device</Text>
          <Text style={styles.p}>
            • Browsing history, bookmarks, tabs.{'\n'}
            • Every prompt and reply from the assistant.{'\n'}
            • The downloaded model file ({DEFAULT_MODEL.displayName}, ~
            {formatBytes(DEFAULT_MODEL.sizeBytes)}).
          </Text>

          <Text style={styles.h2}>What touches the network</Text>
          <Text style={styles.p}>
            1. Web requests you make by tapping a link or entering a URL — same as any browser.{'\n'}
            2. One-time download of the model weights from huggingface.co.{'\n'}
            That's it. No analytics, no crash reports, no remote config, no telemetry.
          </Text>

          <Text style={styles.h2}>What the assistant sees</Text>
          <Text style={styles.p}>
            Only the text of the page that's currently open, extracted with an open-source DOM
            heuristic (inspired by Mozilla's Readability), plus your message. It never sees other
            tabs, your history, your bookmarks, or the source HTML — and it never leaves the device.
          </Text>

          <Text style={styles.h2}>License</Text>
          <Text style={styles.p}>
            App: Apache License 2.0. Default model ({DEFAULT_MODEL.displayName}) is {DEFAULT_MODEL.license}.
          </Text>

          <Text style={styles.h2}>Source</Text>
          <Text style={styles.p}>https://github.com/frederico-kluser/browser-llm</Text>
        </ScrollView>
      </View>
    </Modal>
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
  body: { padding: 16, gap: 8 },
  h2: { color: '#e8ecf3', fontSize: 15, fontWeight: '700', marginTop: 12 },
  p: { color: '#aab3c1', fontSize: 14, lineHeight: 20 },
});
