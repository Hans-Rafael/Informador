import { LanguagePicker } from '@/components/language-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
        <Appbar.Action icon="close" onPress={close} accessibilityLabel={t('account.close')} />
        <Appbar.Content title={t('account.title')} />
      </Appbar.Header>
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
                {t('account.sentTo', { email: address })}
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
                {t('account.confirm')}
              </Button>
              <Button disabled={busy} onPress={send}>
                {t('account.resend')}
              </Button>
              <Button disabled={busy} onPress={() => changeMode(mode)}>
                {t('account.changeEmail')}
              </Button>
            </>
          ) : (
            <Button mode="contained" loading={busy} disabled={busy || !validEmail} onPress={send}>
              {t('account.sendCode')}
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
