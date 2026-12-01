import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  Divider,
  IconButton,
  SegmentedButtons,
  Switch,
  Text,
  useTheme,
} from 'react-native-paper';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { AlertCard } from '@/components/alert-card';
import { BevelButton } from '@/components/bevel-button';
import { CategoryChips } from '@/components/category-chips';
import { EmptyState } from '@/components/empty-state';
import { RADIUS_OPTIONS } from '@/lib/categories';
import type { PushFailure } from '@/lib/push';
import { remoteEnabled } from '@/lib/supabase';
import { formatRadius } from '@/lib/geo';
import { useAlertsNear, useStore } from '@/lib/store';
import type { CategoryId, DateFilter, SortBy } from '@/lib/types';

export default function AlertasScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { location, filters, setFilters, resetFilters, pushEnabled, setPushEnabled } = useStore();
  const alerts = useAlertsNear(location, filters.radius, true);
  const [showFilters, setShowFilters] = useState(false);

  const activeFilters =
    filters.categories.length + (filters.date !== 'todo' ? 1 : 0) + (filters.onlyValidated ? 1 : 0);

  // El radio no cuenta como filtro: es un ajuste de zona, no se "quita".
  const clearFilters = () => setFilters({ categories: [], date: 'todo', onlyValidated: false });

  const PUSH_ERRORS: Record<PushFailure, string> = {
    denied: t('alerts.pushDenied'),
    'no-device': t('alerts.pushNoDevice'),
    error: t('alerts.pushError'),
  };
  async function togglePush(on: boolean) {
    const failure = await setPushEnabled(on);
    if (failure) Alert.alert(t('alerts.pushFailTitle'), PUSH_ERRORS[failure]);
  }

  const toggleCategory = (id: CategoryId) =>
    setFilters({
      categories: filters.categories.includes(id)
        ? filters.categories.filter((c) => c !== id)
        : [...filters.categories, id],
    });

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <AppHeader title={t('alerts.title')}>
        <BevelButton
          icon={activeFilters > 0 ? 'filter' : 'filter-outline'}
          active={activeFilters > 0}
          onPress={() => setShowFilters(true)}
          accessibilityLabel={t('alerts.filters')}
        />
      </AppHeader>

      {/* Acceso rápido por categoría */}
      <CategoryChips selected={filters.categories} onToggle={toggleCategory} />

      <View style={styles.summaryRow}>
        <Text variant="labelLarge" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.summaryText, { color: theme.colors.onSurfaceVariant }]}>
          {t('alerts.summary', { count: alerts.length, radius: formatRadius(filters.radius) })}
          {filters.sortBy === 'cercania' ? t('alerts.byProximity') : t('alerts.byRecent')}
        </Text>
        {activeFilters > 0 && (
          <Button compact icon="filter-remove-outline" onPress={clearFilters}>
            {t('alerts.clearFilters')}
          </Button>
        )}
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(a) => a.id}
        renderItem={({ item }) => <AlertCard alert={item} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="filter-remove-outline"
            title={t('alerts.noResultsTitle')}
            message={t('alerts.noResultsMessage')}
            action={activeFilters > 0 ? { label: t('alerts.clearFilters'), onPress: clearFilters } : undefined}
          />
        }
      />

      <Modal
        visible={showFilters}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowFilters(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setShowFilters(false)}
          accessibilityLabel={t('alerts.closeFilters')}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.colors.elevation.level3, paddingBottom: insets.bottom + 16 },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.colors.outlineVariant }]} />
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.sheetHeader}>
              <Text variant="titleLarge">{t('alerts.filters')}</Text>
              <IconButton
                icon="close"
                onPress={() => setShowFilters(false)}
                accessibilityLabel={t('alerts.closeFilters')}
              />
            </View>

            {/* Indica con qué datos trabaja la app: útil para saber si las claves de Supabase llegaron. */}
            <Text variant="labelSmall" style={[styles.modeCaption, { color: theme.colors.onSurfaceVariant }]}>
              {remoteEnabled ? t('alerts.connected') : t('alerts.localMode')}
            </Text>

            <Text variant="titleSmall" style={styles.label}>{t('alerts.date')}</Text>
            <SegmentedButtons
              value={filters.date}
              onValueChange={(v) => setFilters({ date: v as DateFilter })}
              buttons={[
                { value: 'hoy', label: t('alerts.today') },
                { value: 'semana', label: t('alerts.week') },
                { value: 'todo', label: t('alerts.all') },
              ]}
            />

            <Text variant="titleSmall" style={styles.label}>{t('alerts.proximity')}</Text>
            <View style={styles.radiusRow}>
              {RADIUS_OPTIONS.map((r) => (
                <Chip
                  key={r}
                  selected={filters.radius === r}
                  showSelectedOverlay
                  onPress={() => setFilters({ radius: r })}
                >
                  {formatRadius(r)}
                </Chip>
              ))}
            </View>

            <Text variant="titleSmall" style={styles.label}>{t('alerts.sortBy')}</Text>
            <SegmentedButtons
              value={filters.sortBy}
              onValueChange={(v) => setFilters({ sortBy: v as SortBy })}
              buttons={[
                { value: 'fecha', label: t('alerts.sortDate'), icon: 'clock-outline' },
                { value: 'cercania', label: t('alerts.sortProximity'), icon: 'map-marker-distance' },
              ]}
            />

            <Divider style={styles.divider} />
            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text variant="bodyLarge">{t('alerts.onlyValidated')}</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t('alerts.onlyValidatedHint')}
                </Text>
              </View>
              <Switch value={filters.onlyValidated} onValueChange={(v) => setFilters({ onlyValidated: v })} />
            </View>

            {remoteEnabled && (
              <View style={[styles.switchRow, styles.pushRow]}>
                <View style={styles.flex}>
                  <Text variant="bodyLarge">{t('alerts.notify')}</Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {t('alerts.notifyHint', { radius: formatRadius(filters.radius) })}
                  </Text>
                </View>
                <Switch value={pushEnabled} onValueChange={togglePush} />
              </View>
            )}

            <View style={styles.actions}>
              <Button onPress={resetFilters}>{t('alerts.reset')}</Button>
              <Button mode="contained" onPress={() => setShowFilters(false)}>
                {t('alerts.view', { count: alerts.length })}
              </Button>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, paddingBottom: 8 },
  summaryText: { flex: 1 },
  list: { paddingBottom: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    maxHeight: '85%',
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  // Margen negativo para que la X quede alineada con el borde derecho del contenido.
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -12 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginBottom: 12 },
  label: { marginTop: 16, marginBottom: 8 },
  radiusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  divider: { marginVertical: 16 },
  pushRow: { marginTop: 16 },
  modeCaption: { marginTop: -4 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 24 },
});
