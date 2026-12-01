import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Appbar,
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

const ALIAS_MAX = 40;

export default function PerfilScreen() {
  const theme = useTheme();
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
    } catch {
      setMessage(failure);
    } finally {
      setBusy(null);
    }
  }

  const submitAlias = () =>
    run('alias', 'No pudimos guardar el alias. Revisá tu conexión.', async () => {
      if (!userId || !profile) return;
      await saveAlias(userId, alias);
      setProfile({ ...profile, alias: alias.trim() });
      setMessage('Alias guardado. Se usa en las alertas que publiques desde ahora.');
    });

  const changeAvatar = () =>
    run('avatar', 'No pudimos cambiar la foto. Revisá tu conexión.', async () => {
      if (!userId || !profile) return;
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setMessage('Necesitamos permiso para acceder a tus fotos.');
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
        ? 'No pudimos cerrar la sesión. Revisá tu conexión.'
        : 'No pudimos eliminar la cuenta. Revisá tu conexión e intentá de nuevo.',
      async () => {
        await (kind === 'salir' ? signOut() : deleteAccount());
        router.replace('/');
      },
    );
  };

  const header = (
    <Appbar.Header elevated>
      <Appbar.BackAction onPress={close} />
      <Appbar.Content title="Mi perfil" />
    </Appbar.Header>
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
            title="No iniciaste sesión"
            message="Creá tu cuenta o ingresá para ver tu perfil."
            action={{ label: 'Ir a Mi cuenta', onPress: () => router.replace('/cuenta') }}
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
            {profile?.avatarPath ? 'Cambiar foto' : 'Agregar foto (opcional)'}
          </Button>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {user?.email}
          </Text>
        </View>

        {loadFailed ? (
          <EmptyState
            icon="wifi-off"
            title="No pudimos cargar tu perfil"
            message="Revisá tu conexión e intentá de nuevo."
            action={{ label: 'Reintentar', onPress: load }}
          />
        ) : !profile ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <>
            <View style={styles.form}>
              <TextInput
                mode="outlined"
                label="Alias"
                value={alias}
                onChangeText={setAlias}
                maxLength={ALIAS_MAX}
                disabled={busy !== null}
              />
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                Es público: aparece como autor de tus alertas nuevas.
              </Text>
              <Button
                mode="contained"
                loading={busy === 'alias'}
                disabled={busy !== null || alias.trim() === profile.alias}
                onPress={submitAlias}
              >
                Guardar alias
              </Button>
            </View>

            <List.Subheader>Mis alertas ({myAlerts.length})</List.Subheader>
            {myAlerts.length === 0 ? (
              <Text variant="bodyMedium" style={styles.none}>
                Todavía no publicaste alertas.
              </Text>
            ) : (
              myAlerts.map((a) => (
                <AlertCard key={a.id} alert={{ ...a, distance: distanceMeters(location, a.coords) }} />
              ))
            )}
          </>
        )}

        <List.Subheader>Mis sitios ({sites.length})</List.Subheader>
        {sites.map((site) => (
          <List.Item
            key={site.id}
            title={site.name}
            description={SITE_TYPES[site.type].label}
            left={(props) => <List.Icon {...props} icon={SITE_TYPES[site.type].icon} />}
          />
        ))}
        <List.Item
          title="Administrar sitios"
          description="Se guardan solo en este teléfono."
          left={(props) => <List.Icon {...props} icon="star-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => router.dismissTo('/mis-sitios')}
        />

        <List.Subheader>Invitame un café (opcional)</List.Subheader>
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
            Cerrar sesión
          </Button>
          <Button
            icon="delete-forever-outline"
            textColor={theme.colors.error}
            loading={busy === 'eliminar'}
            disabled={busy !== null}
            onPress={() => setDialog('eliminar')}
          >
            Eliminar cuenta
          </Button>
        </View>
      </ScrollView>

      <Portal>
        <Dialog visible={dialog !== null} onDismiss={() => setDialog(null)}>
          <Dialog.Title>{dialog === 'eliminar' ? '¿Eliminar tu cuenta?' : '¿Cerrar sesión?'}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {dialog === 'eliminar'
                ? 'Se borran para siempre tu cuenta, tus alertas, fotos y votos, y los sitios guardados en este teléfono. No se puede deshacer.'
                : 'Los sitios guardados en este teléfono se van a borrar. Tus alertas quedan en tu cuenta.'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialog(null)}>Cancelar</Button>
            <Button textColor={dialog === 'eliminar' ? theme.colors.error : undefined} onPress={confirmDialog}>
              {dialog === 'eliminar' ? 'Eliminar' : 'Cerrar sesión'}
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
