import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Appbar, Button, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlertMap } from '@/components/alert-map';
import { SITE_TYPES } from '@/lib/categories';
import { useStore } from '@/lib/store';
import type { Coords, SiteType } from '@/lib/types';

export default function SitioNuevoScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ type?: SiteType }>();
  const { location, addSite } = useStore();

  const [type, setType] = useState<SiteType>(params.type ?? 'interes');
  const [name, setName] = useState(params.type && params.type !== 'interes' ? t(`siteTypes.${params.type}`) : '');
  const [coords, setCoords] = useState<Coords>(location);

  const save = () => {
    addSite({ type, name: name.trim() || t(`siteTypes.${type}`), coords });
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Appbar.Header>
        <Appbar.Action icon="close" onPress={() => router.back()} accessibilityLabel={t('newSite.close')} />
        <Appbar.Content title={t('newSite.title')} />
      </Appbar.Header>

      <View style={styles.map}>
        <AlertMap center={location} radius={300} picked={coords} onPick={setCoords} />
      </View>
      <Text variant="bodySmall" style={[styles.hint, { color: theme.colors.onSurfaceVariant }]}>
        {t('newSite.hint')}
      </Text>

      <View style={[styles.form, { paddingBottom: insets.bottom + 16 }]}>
        <SegmentedButtons
          value={type}
          onValueChange={(v) => setType(v as SiteType)}
          buttons={(Object.keys(SITE_TYPES) as SiteType[]).map((k) => ({
            value: k,
            label: k === 'interes' ? t('newSite.interest') : t(`siteTypes.${k}`),
            icon: SITE_TYPES[k].icon,
          }))}
        />
        <TextInput
          mode="outlined"
          label={t('newSite.name')}
          placeholder={t('newSite.namePlaceholder')}
          value={name}
          onChangeText={setName}
          maxLength={40}
        />
        <Button mode="contained" icon="content-save" onPress={save}>
          {t('newSite.save')}
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  map: { flex: 1, overflow: 'hidden' },
  hint: { paddingHorizontal: 16, paddingTop: 8 },
  form: { padding: 16, gap: 16 },
});
