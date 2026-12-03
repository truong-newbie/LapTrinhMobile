import { useEffect } from 'react';
import { StatusBar, StyleSheet, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RootNavigator } from '@/navigation';
import { ToastHost } from '@/components/ui';
import { ensureDbReady } from '@/db/sqlite';
import { useAuthStore, useSettingsStore } from '@/stores';
import { theme } from '@/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

export default function App() {
  const initialize = useAuthStore(s => s.initialize);
  const hydrateSettings = useSettingsStore(s => s.hydrate);
  const themeMode = useSettingsStore(s => s.themeMode);
  const systemScheme = useColorScheme();

  const resolvedTheme =
    themeMode === 'system' ? systemScheme ?? 'light' : themeMode;

  useEffect(() => {
    void ensureDbReady().finally(() => {
      initialize();
    });
    void hydrateSettings();
  }, [initialize, hydrateSettings]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar
            barStyle={resolvedTheme === 'dark' ? 'light-content' : 'dark-content'}
            backgroundColor={theme.colors.bg}
          />
          <RootNavigator />
          <ToastHost />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
