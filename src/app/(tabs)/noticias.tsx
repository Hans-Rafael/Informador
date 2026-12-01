import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Appbar, Text, useTheme } from 'react-native-paper';

import { AppHeader } from '@/components/app-header';
import { BevelButton } from '@/components/bevel-button';
import { EmptyState } from '@/components/empty-state';
import { timeAgo } from '@/lib/geo';
import { fetchLocalNews, placeFor, type NewsItem, type Place } from '@/lib/news';
import { useStore } from '@/lib/store';

export default function NoticiasScreen() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { location } = useStore();
  const [place, setPlace] = useState<Place | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const p = await placeFor(location);
      setPlace(p);
      setNews(p ? await fetchLocalNews(p, i18n.language) : []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [location.latitude.toFixed(2), location.longitude.toFixed(2), i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  const empty = loading ? null : failed ? (
    <EmptyState
      icon="wifi-off"
      title={t('news.failTitle')}
      message={t('news.failMessage')}
      action={{ label: t('news.retry'), onPress: load }}
    />
  ) : (
    <EmptyState
      icon="newspaper-variant-outline"
      title={t('news.emptyTitle')}
      message={
        place
          ? t('news.emptyCity', { city: place.city })
          : t('news.emptyNoCity')
      }
      action={{ label: t('news.refresh'), onPress: load }}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <AppHeader title={place ? t('news.titleCity', { city: place.city }) : t('news.title')}>
        <BevelButton icon="refresh" onPress={load} accessibilityLabel={t('news.refresh')} />
      </AppHeader>

      {loading && news.length === 0 ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <FlatList
          data={news}
          keyExtractor={(n) => n.id}
          contentContainerStyle={styles.list}
          refreshing={loading}
          onRefresh={load}
          ListEmptyComponent={empty}
          ListFooterComponent={
            news.length > 0 ? (
              <Text variant="labelSmall" style={[styles.footer, { color: theme.colors.onSurfaceVariant }]}>
                {t('news.footer')}
              </Text>
            ) : null
          }
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(item.url)}
              android_ripple={{ color: theme.colors.surfaceVariant }}
              style={[styles.item, { borderBottomColor: theme.colors.outlineVariant }]}
              accessibilityRole="link"
            >
              <Text variant="labelMedium" style={[styles.source, { color: theme.colors.primary }]}>
                {item.source.toUpperCase()}
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, fontWeight: '500' }}>
                  {'  ·  '}
                  {timeAgo(item.publishedAt)}
                </Text>
              </Text>
              <Text variant={index === 0 ? 'headlineSmall' : 'titleMedium'} style={styles.headline}>
                {item.title}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: 48 },
  list: { paddingBottom: 24, flexGrow: 1 },
  item: { paddingHorizontal: 16, paddingVertical: 16, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  source: { fontWeight: '700', letterSpacing: 0.6 },
  headline: { fontWeight: '800', lineHeight: 26 },
  footer: { textAlign: 'center', marginTop: 8 },
});
