import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';
import { Avatar, useTheme } from 'react-native-paper';

import { BevelButton } from '@/components/bevel-button';

import { useAuth } from '@/lib/auth';
import { avatarUrl } from '@/lib/remote';

/** Acceso a la cuenta en la barra de Inicio: con sesión y foto, muestra la foto. */
export function AccountButton() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const { isRegistered, profile } = useAuth();

  if (!isRegistered) {
    return (
      <BevelButton icon="account-circle-outline" onPress={() => router.push('/cuenta')} accessibilityLabel={t('home.myAccount')} />
    );
  }

  const open = () => router.push('/perfil');
  if (!profile?.avatarPath) {
    return <BevelButton icon="account-circle" active onPress={open} accessibilityLabel={t('home.myProfile')} />;
  }

  return (
    <Pressable
      onPress={open}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.myProfile')}${profile.alias ? `, ${profile.alias}` : ''}`}
    >
      <Avatar.Image size={36} source={{ uri: avatarUrl(profile.avatarPath) }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, minHeight: 48 },
});
