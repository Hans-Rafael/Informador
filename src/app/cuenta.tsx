import { AppHeader } from '@/components/app-header';
import { LanguagePicker } from '@/components/language-picker';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { authErrorMessage, useAuth, type AuthMode } from '@/lib/auth';
import { remoteEnabled } from '@/lib/supabase';

// El largo del código se configura en Supabase (Email OTP Length), entre 6 y 10 dígitos.
const CODE_MIN_LENGTH = 6;
const CODE_MAX_LENGTH = 10;

// Supabase deja pedir un correo cada 60 s y el código vale 1 h (y solo sirve el más reciente).
// Guardamos el último envío para poder volver a escribir el código sin pedir otro correo.
const PENDING_KEY = 'infobarrio:codigo-pendiente';
const RESEND_MS = 60_000;
const VALID_MS = 50 * 60_000;
type Pending = { mode: AuthMode; email: string; sentAt: number };

export default function CuentaScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isRegistered, sendCode, confirmCode } = useAuth();

  const [mode, setMode] = useState<AuthMode>('registro');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wrongTab, setWrongTab] = useState(false);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const address = email.trim().toLowerCase();
  const validEmail = /^\S+@\S+\.\S+$/.test(address);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setWrongTab(false);
    try {
      await action();
    } catch (e) {
      setError(authErrorMessage(e));
      // Un código de ingreso no sirve en «Crear cuenta» y al revés: lo más común al fallar.
      setWrongTab(typeof e === 'object' && e !== null && (e as { code?: string }).code === 'otp_expired');
    } finally {
      setBusy(false);
    }
  }

  const remember = (pending: Pending | null) =>
    (pending ? AsyncStorage.setItem(PENDING_KEY, JSON.stringify(pending)) : AsyncStorage.removeItem(PENDING_KEY)).catch(() => {});

  // Al volver a la pantalla, retoma el paso del código si el último envío sigue vigente.
  useEffect(() => {
    AsyncStorage.getItem(PENDING_KEY)
      .then((raw) => {
        const saved: Pending | null = raw ? JSON.parse(raw) : null;
        if (!saved || Date.now() - saved.sentAt > VALID_MS) return AsyncStorage.removeItem(PENDING_KEY);
        setMode(saved.mode);
        setEmail(saved.email);
        setSentAt(saved.sentAt);
        setCodeSent(true);
      })
      .catch(() => {});
  }, []);

  // Con la sesión iniciada ya no hace falta recordar el envío.
  useEffect(() => {
    if (isRegistered) AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
  }, [isRegistered]);

  // Cuenta regresiva del reenvío.
  const remaining = sentAt === null ? 0 : Math.max(0, Math.ceil((sentAt + RESEND_MS - now) / 1000));
  useEffect(() => {
    if (remaining <= 0) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [remaining]);

  const send = () =>
    run(async () => {
      if ((await sendCode(mode, address)) === 'enviado') {
        const time = Date.now();
        setCode('');
        setCodeSent(true);
        setSentAt(time);
        setNow(time);
        remember({ mode, email: address, sentAt: time });
      }
    });

  // Ya tengo un código: escribir el que llegó antes, sin pedir otro correo.
  const haveCode = useCallback(() => {
    const time = Date.now() - RESEND_MS;
    setCode('');
    setCodeSent(true);
    setSentAt(time);
    remember({ mode, email: address, sentAt: time });
  }, [mode, address]); // eslint-disable-line react-hooks/exhaustive-deps

  const confirm = () => run(() => confirmCode(mode, address, code));

  const changeMode = (next: AuthMode) => {
    setMode(next);
    setCodeSent(false);
    setSentAt(null);
    setError('');
    remember(null);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader title={t('account.title')} onBack={close} backIcon="close" backLabel={t('account.close')} />
      <LanguagePicker />

      {!remoteEnabled ? (
        <EmptyState
          icon="cloud-off-outline"
          title={t('account.localTitle')}
          message={t('account.localMessage')}
        />
      ) : isRegistered ? (
        <EmptyState
          icon="account-check-outline"
          title={t('account.haveTitle')}
          message={user?.email ?? ''}
          action={{ label: t('account.seeProfile'), onPress: () => router.replace('/perfil') }}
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
              { value: 'registro', label: t('account.signUp'), disabled: busy },
              { value: 'ingreso', label: t('account.signIn'), disabled: busy },
            ]}
          />
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {mode === 'registro' ? t('account.introSignUp') : t('account.introSignIn')}
          </Text>

          <TextInput
            mode="outlined"
            label={t('account.email')}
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
                label={t('account.code')}
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
                disabled={busy}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={CODE_MAX_LENGTH}
              />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}>
                {t('account.sentTo', { email: address })} {t('account.latestOnly')}
              </Text>
            </View>
          )}

          {error !== '' && (
            <HelperText type="error" accessibilityLiveRegion="polite">
              {error}
            </HelperText>
          )}
          {wrongTab && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('account.wrongTab', { current: mode === 'registro' ? t('account.signUp') : t('account.signIn') })}
            </Text>
          )}

          {codeSent ? (
            <>
              <Button mode="contained" loading={busy} disabled={busy || code.length < CODE_MIN_LENGTH} onPress={confirm}>
                {t('account.confirm')}
              </Button>
              <Button disabled={busy || remaining > 0} onPress={send}>
                {remaining > 0 ? t('account.resendIn', { seconds: remaining }) : t('account.resend')}
              </Button>
              <Button disabled={busy} onPress={() => changeMode(mode)}>
                {t('account.changeEmail')}
              </Button>
            </>
          ) : (
            <>
              <Button mode="contained" loading={busy} disabled={busy || !validEmail} onPress={send}>
                {t('account.sendCode')}
              </Button>
              <Button disabled={busy || !validEmail} onPress={haveCode}>
                {t('account.haveCode')}
              </Button>
            </>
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
