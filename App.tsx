import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BrowserProvider } from '@/state/BrowserContext';
import { AssistantProvider } from '@/state/AssistantContext';
import { RootScreen } from '@/ui/screens/RootScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <BrowserProvider>
        <AssistantProvider>
          <RootScreen />
          <StatusBar style="light" />
        </AssistantProvider>
      </BrowserProvider>
    </SafeAreaProvider>
  );
}
