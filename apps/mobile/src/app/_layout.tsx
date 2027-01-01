import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

const queryClient = new QueryClient();

export default function RootLayout() {
  const themeMode = useMobileStore((s) => s.themeMode);
  const c = themeMode === 'dark' ? mobileTheme.azure : mobileTheme.amber;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" backgroundColor={c.bgBase} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: c.bgBase },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="meditations" />
          <Stack.Screen name="radio" />
          <Stack.Screen name="paths" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="talk/[id]" />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
