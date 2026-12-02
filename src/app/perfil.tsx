import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { AppHeader } from '@/components/app-header';
import { LanguagePicker } from '@/components/language-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Avatar,
  Button,
  Dialog,
  Divider,
  List,
  Portal,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlertCard } from '@/components/alert-card';
import { CoffeeLinkButton } from '@/components/coffee-link-button';
import { EmptyState } from '@/components/empty-state';
import { useAuth } from '@/lib/auth';
import { SITE_TYPES } from '@/lib/categories';
import { COFFEE_LINKS, openCoffeeLink } from '@/lib/coffee';
import { distanceMeters } from '@/lib/geo';
import { avatarUrl, saveAlias, saveAvatar } from '@/lib/remote';
import { useStore } from '@/lib/store';
import { DELETE_ACCOUNT_URL, PRIVACY_URL } from '@/lib/terms';

const ALIAS_MAX = 40;

export default function PerfilScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isRegistered, profile, setProfile, reloadProfile } = useAuth();
  const { location, sites, myAlerts, loadMyAlerts, signOut, deleteAccount } = useStore();
  const userId = isRegistered ? user?.id : undefined;

  const [alias, setAlias] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<'alias' | 'avatar' | 'salir' | 'eliminar' | null>(null);
  const [dialog, setDialog] = useState<'salir' | 'eliminar' | null>(null);
  const [message, setMessage] = useState('');

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const load = useCallback(async () => {
    if (!userId) return;
    setLoadFailed(false);
    try {
      await Promise.all([reloadProfile(), loadMyAlerts()]);
    } catch {
      setLoadFailed(true);
    }
    // loadMyAlerts cambia en cada render del store: solo se recarga al cambiar de usuario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, reloadProfile]);

  useEffect(() => {
    load();
  }, [load]);

  // El campo de texto toma el alias guardado cuando llega o cambia.
  useEffect(() => {
    if (profile) setAlias(profile.alias);
  }, [profile?.alias]); // eslint-disable-line react-hooks/exhaustive-deps

  async function run(kind: NonNullable<typeof busy>, failure: string, action: () => Promise<void>) {
    setBusy(kind);
    try {
      await action();
    } catch (e) {
      // 23505 = violación de unicidad: el alias ya lo usa otra persona.
      setMessage(kind === 'alias' && (e as { code?: string })?.code === '23505' ? t('profile.aliasTaken') : failure);
    } finally {
      setBusy(null);
    }
  }

  const submitAlias = () =>
    run('alias', t('profile.errAlias'), async () => {
      if (!userId || !profile) return;
      await saveAlias(userId, alias);
      setProfile({ ...profile, alias: alias.trim() });
      setMessage(t('profile.aliasSaved'));
    });

  const changeAvatar = () =>
    run('avatar', t('profile.errAvatar'), async () => {
      if (!userId || !profile) return;
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setMessage(t('profile.photoPermission'));
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.5,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (result.canceled) return;
      const avatarPath = await saveAvatar(userId, result.assets[0].uri, profile.avatarPath);
      setProfile({ ...profile, avatarPath });
    });

  const confirmDialog = () => {
    const kind = dialog;
    setDialog(null);
    if (!kind) return;
    run(
      kind,
      kind === 'salir'
        ? t('profile.errSignOut')
        : t('profile.errDelete'),
      async () => {
        await (kind === 'salir' ? signOut() : deleteAccount());
        router.replace('/');
      },
    );
  };

  const header = (
    <AppHeader title={t('profile.title')} onBack={close} backLabel={t('common.back')} />
  );

  if (!isRegistered) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
        {header}
        {/* Mientras se cierra la sesión no se ofrece registrarse. */}
        {busy ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <EmptyState
            icon="account-circle-outline"
            title={t('profile.notSignedTitle')}
            message={t('profile.notSignedMessage')}
            action={{ label: t('profile.goAccount'), onPress: () => router.replace('/cuenta') }}
          />
        )}
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      {header}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View style={styles.identity}>
          {profile?.avatarPath ? (
            <Avatar.Image size={96} source={{ uri: avatarUrl(profile.avatarPath) }} />
          ) : (
            <Avatar.Icon size={96} icon="account" />
          )}
          <Button compact loading={busy === 'avatar'} disabled={!profile || busy !== null} onPress={changeAvatar}>
            {profile?.avatarPath ? t('profile.changePhoto') : t('profile.addPhoto')}
          </Button>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {user?.email}
          </Text>
        </View>

        {loadFailed ? (
          <EmptyState
            icon="wifi-off"
            title={t('profile.loadFailTitle')}
            message={t('profile.loadFailMessage')}
            action={{ label: t('profile.retry'), onPress: load }}
          />
        ) : !profile ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <>
            <View style={styles.form}>
              <TextInput
                mode="outlined"
                label={t('profile.alias')}
                value={alias}
                onChangeText={setAlias}
                maxLength={ALIAS_MAX}
                disabled={busy !== null}
              />
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t('profile.aliasHint')}
              </Text>
              <Button
                mode="contained"
                loading={busy === 'alias'}
                disabled={busy !== null || alias.trim() === profile.alias}
                onPress={submitAlias}
              >
                {t('profile.saveAlias')}
              </Button>
            </View>

            <List.Subheader>{t('profile.myAlerts', { count: myAlerts.length })}</List.Subheader>
            {myAlerts.length === 0 ? (
              <Text variant="bodyMedium" style={styles.none}>
                {t('profile.noAlerts')}
              </Text>
            ) : (
              myAlerts.map((a) => (
                <AlertCard key={a.id} alert={{ ...a, distance: distanceMeters(location, a.coords) }} />
              ))
            )}
          </>
        )}

        <List.Subheader>{t('profile.mySites', { count: sites.length })}</List.Subheader>
        {sites.map((site) => (
          <List.Item
            key={site.id}
            title={site.name}
            description={t(`siteTypes.${site.type}`)}
            left={(props) => <List.Icon {...props} icon={SITE_TYPES[site.type].icon} />}
          />
        ))}
        <List.Item
          title={t('profile.manageSites')}
          description={t('profile.sitesLocal')}
          left={(props) => <List.Icon {...props} icon="star-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.dismissTo('/mis-sitios')}
        />
        <LanguagePicker />
        <List.Item
          title={t('profile.privacyLink')}
          left={(props) => <List.Icon {...props} icon="shield-lock-outline" />}
          right={(props) => <List.Icon {...props} icon="open-in-new" />}
          onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)}
        />
        <List.Item
          title={t('profile.deleteWeb')}
          left={(props) => <List.Icon {...props} icon="account-remove-outline" />}
          right={(props) => <List.Icon {...props} icon="open-in-new" />}
          onPress={() => WebBrowser.openBrowserAsync(DELETE_ACCOUNT_URL)}
        />

        <List.Subheader>{t('profile.invite')}</List.Subheader>
        <View style={styles.coffee}>
          {COFFEE_LINKS.map((link) => (
            <CoffeeLinkButton
              key={link.id}
              label={link.label}
              icon={link.icon}
              colors={link.colors}
              textColor={link.textColor}
              onPress={() => openCoffeeLink(link.url)}
            />
          ))}
        </View>

        <Divider style={styles.divider} />
        <View style={styles.form}>
          <Button
            mode="outlined"
            icon="logout"
            loading={busy === 'salir'}
            disabled={busy !== null}
            onPress={() => setDialog('salir')}
          >
            {t('profile.signOut')}
          </Button>
          <Button
            icon="delete-forever-outline"
            textColor={theme.colors.error}
            loading={busy === 'eliminar'}
            disabled={busy !== null}
            onPress={() => setDialog('eliminar')}
          >
            {t('profile.deleteAccount')}
          </Button>
        </View>
      </ScrollView>

      <Portal>
        <Dialog visible={dialog !== null} onDismiss={() => setDialog(null)}>
          <Dialog.Title>{dialog === 'eliminar' ? t('profile.deleteTitle') : t('profile.signOutTitle')}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {dialog === 'eliminar'
                ? t('profile.deleteBody')
                : t('profile.signOutBody')}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialog(null)}>{t('profile.cancel')}</Button>
            <Button textColor={dialog === 'eliminar' ? theme.colors.error : undefined} onPress={confirmDialog}>
              {dialog === 'eliminar' ? t('profile.delete') : t('profile.signOut')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={message !== ''} onDismiss={() => setMessage('')}>
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: 32 },
  identity: { alignItems: 'center', paddingTop: 24, paddingBottom: 8, gap: 4 },
  form: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  none: { paddingHorizontal: 16, paddingBottom: 8 },
  divider: { marginVertical: 8 },
  coffee: { paddingHorizontal: 16, paddingVertical: 4, gap: 14 },
});
