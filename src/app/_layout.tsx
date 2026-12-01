import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { PushBridge } from '@/components/push-bridge';
import { Welcome } from '@/components/welcome';
import '@/i18n';
import { AuthProvider } from '@/lib/auth';
import { configureNotifications } from '@/lib/push';
import { StoreProvider, useStore } from '@/lib/store';
import { navDark, navLight, paperDark, paperLight } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();
configureNotifications();

function RootStack() {
  const { ready, onboarded } = useStore();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  if (!onboarded) return <Welcome />;

  return (
    <>
      <PushBridge />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="alerta/[id]" />
        <Stack.Screen name="compartir" options={{ presentation: 'modal' }} />
        <Stack.Screen name="sitio-nuevo" options={{ presentation: 'modal' }} />
        <Stack.Screen name="cuenta" options={{ presentation: 'modal' }} />
        <Stack.Screen name="perfil" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  return (
    <PaperProvider theme={dark ? paperDark : paperLight}>
      <ThemeProvider value={dark ? navDark : navLight}>
        <AuthProvider>
          <StoreProvider>
            <StatusBar style={dark ? 'light' : 'dark'} />
            <RootStack />
          </StoreProvider>
        </AuthProvider>
      </ThemeProvider>
    </PaperProvider>
  );
}
