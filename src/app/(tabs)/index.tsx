import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Appbar, Badge, Banner, Button, IconButton, Menu, Text, useTheme } from 'react-native-paper';

import { BottomSheet } from '@/components/bottom-sheet';
import { AlertCard } from '@/components/alert-card';
import { AccountButton } from '@/components/account-button';
import { AlertMap } from '@/components/alert-map';
import { EmptyState } from '@/components/empty-state';
import { useAuth } from '@/lib/auth';
import { RADIUS_OPTIONS } from '@/lib/categories';
import { formatRadius } from '@/lib/geo';
import { useAlertsNear, useStore } from '@/lib/store';
import { remoteEnabled } from '@/lib/supabase';

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { location, locationGranted, locating, filters, setFilters, refreshLocation } = useStore();
  const alerts = useAlertsNear(location, filters.radius);
  const { isRegistered, profile } = useAuth();
  const alias = isRegistered ? profile?.alias ?? '' : '';
  const [radiusMenu, setRadiusMenu] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [areaHeight, setAreaHeight] = useState(0);
  // Cada pulsación de la mira recentra el mapa, aunque tu ubicación no haya cambiado.
  const [recenter, setRecenter] = useState(0);

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header mode="small" elevated>
        <Appbar.Content
          title={
            <View>
              <Text variant="titleLarge" style={{ color: theme.colors.primary, fontWeight: '700' }}>
                InfoBarrio
              </Text>
              {alias !== '' && (
                <Text variant="labelLarge" numberOfLines={1} style={{ color: theme.colors.tertiary }}>
                  {alias}
                </Text>
              )}
            </View>
          }
        />
        <Menu
          visible={radiusMenu}
          onDismiss={() => setRadiusMenu(false)}
          anchor={
            <Button icon="radius-outline" compact onPress={() => setRadiusMenu(true)}>
              {formatRadius(filters.radius)}
            </Button>
          }
        >
          {RADIUS_OPTIONS.map((r) => (
            <Menu.Item
              key={r}
              title={`Radio de ${formatRadius(r)}`}
              leadingIcon={r === filters.radius ? 'check' : undefined}
              onPress={() => {
                setFilters({ radius: r });
                setRadiusMenu(false);
              }}
            />
          ))}
        </Menu>
        {remoteEnabled && <AccountButton />}
      </Appbar.Header>

      <Banner
        visible={!locationGranted && !bannerDismissed}
        icon="map-marker-off"
        actions={[
          { label: 'Ahora no', onPress: () => setBannerDismissed(true) },
          { label: 'Activar ubicación', onPress: refreshLocation },
        ]}
      >
        Activá tu ubicación para ver lo que pasa a la vuelta de tu esquina. Mientras tanto
        mostramos Palermo.
      </Banner>

      <View style={styles.map} onLayout={(e) => setAreaHeight(e.nativeEvent.layout.height)}>
        <AlertMap
          center={location}
          radius={filters.radius}
          alerts={alerts}
          recenterSignal={recenter}
          onOpenAlert={(a) => router.push({ pathname: '/alerta/[id]', params: { id: a.id } })}
        />
        <BottomSheet
          height={areaHeight}
          accessory={
            <View style={styles.accessory}>
              <IconButton
                icon="crosshairs-gps"
                mode="contained-tonal"
                loading={locating}
                disabled={locating}
                onPress={() => {
                  // Primero volvemos ya a la última ubicación conocida; el GPS puede tardar varios
                  // segundos y, si encuentra otra posición, el mapa se recentra solo al llegar.
                  setRecenter((n) => n + 1);
                  refreshLocation();
                }}
                accessibilityLabel="Centrar en mi ubicación"
              />
            </View>
          }
          header={
            <View style={styles.sectionHeader}>
              <Text variant="titleMedium">En esta zona</Text>
              <Badge
                size={28}
                style={{ backgroundColor: theme.colors.primaryContainer, color: theme.colors.onPrimaryContainer }}
              >
                {alerts.length}
              </Badge>
            </View>
          }
        >
          {(_expanded, hiddenBottom) => (
            <FlatList
              data={alerts}
              keyExtractor={(a) => a.id}
              renderItem={({ item }) => <AlertCard alert={item} />}
              contentContainerStyle={{ paddingBottom: hiddenBottom + 16 }}
              ListEmptyComponent={
                <EmptyState
                  icon="map-search-outline"
                  title="Todo tranquilo por acá"
                  message="No hay alertas en tu radio. Ampliá el radio o compartí lo que está pasando."
                />
              }
            />
          )}
        </BottomSheet>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  map: { flex: 1, overflow: 'hidden' },
  accessory: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
