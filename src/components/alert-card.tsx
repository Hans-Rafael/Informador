import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

import { categoryLabel, categoryTextColor, getCategory } from '@/lib/categories';
import { formatDistance, timeAgo } from '@/lib/geo';
import { isDemo, type AlertWithDistance } from '@/lib/store';
import { StatusBadge } from './status-badge';


export function AlertCard({ alert }: { alert: AlertWithDistance }) {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const category = getCategory(alert.category);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/alerta/[id]', params: { id: alert.id } })}
      android_ripple={{ color: theme.colors.surfaceVariant }}
      style={[styles.card, { borderBottomColor: theme.colors.outlineVariant }]}
      accessibilityRole="button"
    >
      <View style={styles.text}>
        <View style={styles.topRow}>
          <View style={[styles.dot, { backgroundColor: category.color }]} />
          <Text variant="labelMedium" style={[styles.category, { color: categoryTextColor(alert.category, theme.dark) }]}>
            {categoryLabel(alert.category).toUpperCase()}
          </Text>
        </View>
        <Text variant="titleMedium" numberOfLines={3} style={styles.title}>
          {alert.title}
        </Text>
        <Text variant="bodySmall" numberOfLines={2} style={{ color: theme.colors.onSurfaceVariant }}>
          {alert.description}
        </Text>
        <View style={styles.meta}>
          <Icon source="map-marker-outline" size={14} color={theme.colors.onSurfaceVariant} />
          <Text variant="labelSmall" numberOfLines={2} style={[styles.metaText, { color: theme.colors.onSurfaceVariant }]}>
            {timeAgo(alert.createdAt)} · {formatDistance(alert.distance)} · {t('card.by', { name: alert.mine ? t('card.you') : alert.author.name })}{alert.author.level && alert.author.level !== 'nuevo' ? ` · ${t(`reputation.${alert.author.level}`)}` : ''}
          </Text>
        </View>
        <View style={styles.badges}>
          <StatusBadge alert={alert} />
          {isDemo(alert) && (
            <View style={styles.badge}>
              <Icon source="flask-outline" size={14} color={theme.colors.onSurfaceVariant} />
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t('status.demo')}
              </Text>
            </View>
          )}
        </View>
      </View>
      {alert.imageUri ? (
        <Image source={{ uri: alert.imageUri }} style={styles.thumb} contentFit="cover" />
      ) : (
        <View style={[styles.thumb, styles.iconTile, { backgroundColor: category.color }]}>
          <Icon source={category.icon} size={36} color="#FFFFFF" />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  // minWidth: 0 deja que el texto se encoja dentro del flex en lugar de desbordar la fila.
  text: { flex: 1, minWidth: 0, gap: 4 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  category: { fontWeight: '700', letterSpacing: 0.6 },
  title: { fontWeight: '700', lineHeight: 22 },
  meta: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 2 },
  metaText: { flex: 1 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 2 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  thumb: { width: 96, height: 96, borderRadius: 14 },
  iconTile: { alignItems: 'center', justifyContent: 'center' },
});
