import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, FAB, IconButton, List, Text, useTheme } from 'react-native-paper';

import { AppHeader } from '@/components/app-header';
import { AlertCard } from '@/components/alert-card';
import { EmptyState } from '@/components/empty-state';
import { SITE_TYPES } from '@/lib/categories';
import { formatRadius } from '@/lib/geo';
import { useAlertsNear, useStore } from '@/lib/store';
import type { Site, SiteType } from '@/lib/types';

function SiteItem({ site, expanded, onToggle }: { site: Site; expanded: boolean; onToggle: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { filters, removeSite } = useStore();
  const alerts = useAlertsNear(site.coords, filters.radius);

  return (
    <Card mode="contained" style={styles.card}>
      <List.Item
        title={site.name}
        description={t('sites.summary', { type: t(`siteTypes.${site.type}`), count: alerts.length, radius: formatRadius(filters.radius) })}
        left={(props) => <List.Icon {...props} icon={SITE_TYPES[site.type].icon} color={theme.colors.primary} />}
        right={() => (
          <View style={styles.row}>
            <IconButton icon="delete-outline" onPress={() => removeSite(site.id)} accessibilityLabel={t('sites.delete')} />
            <List.Icon icon={expanded ? 'chevron-up' : 'chevron-down'} />
          </View>
        )}
        onPress={onToggle}
      />
      {expanded && (
        <View style={styles.alerts}>
          {alerts.length === 0 ? (
            <Text variant="bodyMedium" style={[styles.none, { color: theme.colors.onSurfaceVariant }]}>
              {t('sites.noneNear')}
            </Text>
          ) : (
            alerts.map((a) => <AlertCard key={a.id} alert={a} />)
          )}
        </View>
      )}
    </Card>
  );
}

export default function MisSitiosScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { sites } = useStore();
  const [expanded, setExpanded] = useState<string | null>(null);

  const missing = (['casa', 'trabajo'] as SiteType[]).filter((t) => !sites.some((s) => s.type === t));
  const add = (type: SiteType) => router.push({ pathname: '/sitio-nuevo', params: { type } });

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <AppHeader title={t('sites.title')} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodyMedium" style={[styles.intro, { color: theme.colors.onSurfaceVariant }]}>
          {t('sites.intro')}
        </Text>

        {missing.map((type) => (
          <Card key={type} mode="outlined" style={styles.card} onPress={() => add(type)}>
            <List.Item
              title={t('sites.addType', { type: t(`siteTypes.${type}`).toLowerCase() })}
              left={(props) => <List.Icon {...props} icon={SITE_TYPES[type].icon} />}
              right={(props) => <List.Icon {...props} icon="plus" />}
            />
          </Card>
        ))}

        {sites.map((site) => (
          <SiteItem
            key={site.id}
            site={site}
            expanded={expanded === site.id}
            onToggle={() => setExpanded(expanded === site.id ? null : site.id)}
          />
        ))}

        {sites.length === 0 && (
          <EmptyState
            icon="map-marker-star-outline"
            title={t('sites.emptyTitle')}
            message={t('sites.emptyMessage')}
            action={{ label: t('sites.add'), onPress: () => add('interes') }}
          />
        )}
      </ScrollView>

      {sites.length > 0 && <FAB icon="map-marker-plus" label={t('sites.add')} style={styles.fab} onPress={() => add('interes')} />}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingVertical: 8, paddingBottom: 96 },
  intro: { paddingHorizontal: 16, paddingBottom: 8 },
  card: { marginHorizontal: 16, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  alerts: { paddingBottom: 4 },
  none: { paddingHorizontal: 16, paddingBottom: 16 },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
