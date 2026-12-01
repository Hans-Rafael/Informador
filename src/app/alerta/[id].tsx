import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  Chip,
  Dialog,
  Icon,
  Menu,
  Portal,
  ProgressBar,
  RadioButton,
  Snackbar,
  Text,
  useTheme,
} from 'react-native-paper';

import { AppHeader } from '@/components/app-header';
import { BevelButton } from '@/components/bevel-button';
import { AlertMap } from '@/components/alert-map';
import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { categoryLabel, categoryTextColor, getCategory, REPORT_KINDS, VALIDATED_THRESHOLD } from '@/lib/categories';
import { distanceMeters, formatDistance, timeAgo } from '@/lib/geo';
import { isDemo, isExpired, isHidden, useStore } from '@/lib/store';
import type { ReportKind } from '@/lib/types';

export default function AlertaScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { alerts, myAlerts, location, validatedIds, reportedIds, validateAlert, reportAlert } = useStore();
  // Las tuyas pueden estar fuera de la zona cargada (se abren desde el perfil).
  const alert = alerts.find((a) => a.id === id) ?? myAlerts.find((a) => a.id === id);

  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportKind, setReportKind] = useState<ReportKind>(REPORT_KINDS[0].kind);
  const [message, setMessage] = useState('');

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!alert || isHidden(alert) || isExpired(alert)) {
    return (
      <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
        <AppHeader title={t('detail.alert')} onBack={back} backLabel={t('common.back')} />
        <EmptyState
          icon="eye-off-outline"
          title={t('detail.unavailableTitle')}
          message={t('detail.unavailableMessage')}
        />
      </View>
    );
  }

  const category = getCategory(alert.category);
  const validated = validatedIds.includes(alert.id);
  const reported = reportedIds.includes(alert.id);

  const share = () =>
    Share.share({
      message: t('detail.shareText', { category: categoryLabel(alert.category), title: alert.title, description: alert.description }),
    });

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <AppHeader title={categoryLabel(alert.category)} onBack={back} backLabel={t('common.back')}>
        <Menu
          visible={menuOpen}
          onDismiss={() => setMenuOpen(false)}
          anchor={<BevelButton icon="dots-vertical" onPress={() => setMenuOpen(true)} accessibilityLabel={t('detail.more')} />}
        >
          <Menu.Item
            leadingIcon="share-variant"
            title={t('detail.share')}
            onPress={() => {
              setMenuOpen(false);
              share();
            }}
          />
          <Menu.Item
            leadingIcon="flag-outline"
            title={reported ? t('detail.reported') : t('detail.report')}
            disabled={reported || alert.mine}
            onPress={() => {
              setMenuOpen(false);
              setReportOpen(true);
            }}
          />
        </Menu>
      </AppHeader>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.map}>
          <AlertMap center={alert.coords} radius={200} alerts={[alert]} interactive={false} />
        </View>

        <View style={styles.body}>
          <View style={styles.row}>
            <Chip icon={category.icon} compact textStyle={{ color: categoryTextColor(alert.category, theme.dark) }}>
              {categoryLabel(alert.category)}
            </Chip>
            <StatusBadge alert={alert} size={16} />
            {isDemo(alert) && (
              <Chip icon="flask-outline" compact>
                {t('status.demo')}
              </Chip>
            )}
          </View>

          <Text variant="headlineSmall">{alert.title}</Text>
          <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t('detail.meta', { time: timeAgo(alert.createdAt), distance: formatDistance(distanceMeters(location, alert.coords)) })}
          </Text>

          {alert.imageUri && <Image source={{ uri: alert.imageUri }} style={styles.image} contentFit="cover" />}

          <Text variant="bodyLarge">{alert.description}</Text>

          {/* Ver valoración de la información */}
          <Card mode="outlined">
            <Card.Title
              title={alert.mine ? t('detailYou') : alert.author.name}
              subtitle={t('detail.contributions', { count: alert.author.contributions }) + (alert.author.level && alert.author.level !== 'nuevo' ? ` · ${t(`reputation.${alert.author.level}`)}` : '')}
              left={(props) => <Avatar.Text {...props} label={(alert.mine ? t('detailYou') : alert.author.name).slice(0, 1)} />}
              right={
                alert.author.rating === undefined
                  ? undefined
                  : () => (
                      <View style={[styles.row, styles.rating]}>
                        <Icon source="star" size={18} color="#F9A825" />
                        <Text variant="titleMedium">{alert.author.rating?.toFixed(1)}</Text>
                      </View>
                    )
              }
            />
            <Card.Content style={styles.validation}>
              <View style={styles.rowBetween}>
                <View style={styles.row}>
                  <Icon source="eye-check-outline" size={18} color={theme.colors.onSurfaceVariant} />
                  <Text variant="bodyMedium">
                    {t('detail.confirmed', { count: alert.validations })}
                  </Text>
                </View>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {Math.min(alert.validations, VALIDATED_THRESHOLD)}/{VALIDATED_THRESHOLD}
                </Text>
              </View>
              <ProgressBar progress={Math.min(alert.validations / VALIDATED_THRESHOLD, 1)} style={styles.progress} />
            </Card.Content>
          </Card>

          {!alert.mine && (
            <Button
              mode={validated ? 'contained-tonal' : 'contained'}
              icon={validated ? 'check-circle' : 'check-circle-outline'}
              disabled={validated}
              onPress={() => {
                validateAlert(alert.id);
                setMessage(t('detail.thanks'));
              }}
              contentStyle={styles.buttonContent}
            >
              {validated ? t('detail.validated') : t('detail.validate')}
            </Button>
          )}
          {alert.mine && (
            <Text variant="bodySmall" style={[styles.center, { color: theme.colors.onSurfaceVariant }]}>
              {t('detail.mine')}
            </Text>
          )}
        </View>
      </ScrollView>

      <Portal>
        <Dialog visible={reportOpen} onDismiss={() => setReportOpen(false)}>
          <Dialog.Icon icon="flag" />
          <Dialog.Title style={styles.center}>{t('detail.report')}</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group value={reportKind} onValueChange={(v) => setReportKind(v as ReportKind)}>
              {REPORT_KINDS.map((r) => (
                <RadioButton.Item key={r.kind} label={t(`reasons.${r.key}`)} value={r.kind} style={styles.radio} />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setReportOpen(false)}>{t('detail.cancel')}</Button>
            <Button
              onPress={() => {
                reportAlert(alert.id, reportKind);
                setReportOpen(false);
                setMessage(t('detail.reportSent'));
              }}
            >
              {t('detail.reportAction')}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={!!message} onDismiss={() => setMessage('')} duration={3000}>
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 32 },
  map: { height: 200, overflow: 'hidden' },
  body: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rating: { marginRight: 16, gap: 4 },
  image: { width: '100%', height: 220, borderRadius: 16 },
  validation: { gap: 8, paddingBottom: 16 },
  progress: { borderRadius: 4, height: 6 },
  buttonContent: { paddingVertical: 6 },
  center: { textAlign: 'center' },
  radio: { paddingHorizontal: 0 },
});
