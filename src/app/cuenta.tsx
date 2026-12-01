import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Button, HelperText, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { authErrorMessage, useAuth, type AuthMode } from '@/lib/auth';
import { remoteEnabled } from '@/lib/supabase';

// El largo del código se configura en Supabase (Email OTP Length), entre 6 y 10 dígitos.
const CODE_MIN_LENGTH = 6;
const CODE_MAX_LENGTH = 10;

export default function CuentaScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isRegistered, sendCode, confirmCode } = useAuth();

  const [mode, setMode] = useState<AuthMode>('registro');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const address = email.trim().toLowerCase();
  const validEmail = /^\S+@\S+\.\S+$/.test(address);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const send = () =>
    run(async () => {
      if ((await sendCode(mode, address)) === 'enviado') {
        setCode('');
        setCodeSent(true);
      }
    });

  const confirm = () => run(() => confirmCode(mode, address, code));

  const changeMode = (next: AuthMode) => {
    setMode(next);
    setCodeSent(false);
    setError('');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Appbar.Header>
        <Appbar.Action icon="close" onPress={close} accessibilityLabel="Cerrar" />
        <Appbar.Content title="Mi cuenta" />
      </Appbar.Header>

      {!remoteEnabled ? (
        <EmptyState
          icon="cloud-off-outline"
          title="Modo local"
          message="Las cuentas necesitan conexión con el servidor."
        />
      ) : isRegistered ? (
        <EmptyState
          icon="account-check-outline"
          title="Ya tenés tu cuenta"
          message={user?.email ?? ''}
          action={{ label: 'Ver mi perfil', onPress: () => router.replace('/perfil') }}
        />
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}
        >
          <SegmentedButtons
            value={mode}
            onValueChange={(v) => changeMode(v as AuthMode)}
            buttons={[
              { value: 'registro', label: 'Crear cuenta', disabled: busy },
              { value: 'ingreso', label: 'Ingresar', disabled: busy },
            ]}
          />
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {mode === 'registro'
              ? 'Es gratis y sin contraseña: te mandamos un código por email. Lo que ya publicaste sigue siendo tuyo.'
              : 'Te mandamos un código a tu email. Lo que publicaste sin cuenta en este teléfono no se pasa a ella.'}
          </Text>

          <TextInput
            mode="outlined"
            label="Email"
            value={email}
            onChangeText={setEmail}
            disabled={busy || codeSent}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
          />

          {codeSent && (
            <View>
              <TextInput
                mode="outlined"
                label="Código del email"
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
                disabled={busy}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={CODE_MAX_LENGTH}
              />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}>
                Enviamos el código a {address}. Puede tardar unos minutos. Si no lo ves, revisá la
                carpeta de spam o correo no deseado.
              </Text>
            </View>
          )}

          {error !== '' && (
            <HelperText type="error" accessibilityLiveRegion="polite">
              {error}
            </HelperText>
          )}

          {codeSent ? (
            <>
              <Button mode="contained" loading={busy} disabled={busy || code.length < CODE_MIN_LENGTH} onPress={confirm}>
                Confirmar
              </Button>
              <Button disabled={busy} onPress={send}>
                Reenviar código
              </Button>
              <Button disabled={busy} onPress={() => changeMode(mode)}>
                Cambiar email
              </Button>
            </>
          ) : (
            <Button mode="contained" loading={busy} disabled={busy || !validEmail} onPress={send}>
              Enviarme el código
            </Button>
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 12 },
});
