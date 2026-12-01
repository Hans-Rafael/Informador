import { useRouter } from 'expo-router';
import { CommonActions } from 'expo-router/react-navigation';
import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { BottomNavigation, Icon } from 'react-native-paper';

import { CoffeeButton } from '@/components/coffee-button';

const TAB_ICONS: Record<string, [focused: string, unfocused: string]> = {
  index: ['home', 'home-outline'],
  alertas: ['alert-circle', 'alert-circle-outline'],
  nueva: ['share-variant', 'share-variant-outline'],
  'mis-sitios': ['star', 'star-outline'],
  noticias: ['newspaper-variant', 'newspaper-variant-outline'],
};

const TAB_KEYS: Record<string, string> = { index: 'home', alertas: 'alerts', nueva: 'share', 'mis-sitios': 'sites', noticias: 'news' };

export default function TabLayout() {
  const router = useRouter();
  const { t } = useTranslation();
  // Alto real de la barra inferior, para que el botón de café flote justo encima.
  const [barHeight, setBarHeight] = useState(80);
  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ navigation, state, descriptors, insets }) => (
        <View onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}>
        <BottomNavigation.Bar
          navigationState={state}
          safeAreaInsets={insets}
          onTabPress={({ route, preventDefault }) => {
            // "Compartir" no es una pantalla de las pestañas: abre el editor como modal.
            if (route.name === 'nueva') {
              preventDefault();
              router.push('/compartir');
              return;
            }
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (event.defaultPrevented) {
              preventDefault();
            } else {
              navigation.dispatch({
                ...CommonActions.navigate(route.name, route.params),
                target: state.key,
              });
            }
          }}
          renderIcon={({ route, focused, color }) => {
            const [on, off] = TAB_ICONS[route.name] ?? ['circle', 'circle-outline'];
            return <Icon source={focused ? on : off} size={24} color={color} />;
          }}
          getLabelText={({ route }) => t(`tabs.${TAB_KEYS[route.name] ?? 'home'}`)}
          getBadge={({ route }) => descriptors[route.key].options.tabBarBadge}
        />
        </View>
      )}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="alertas" options={{ title: t('tabs.alerts') }} />
      <Tabs.Screen name="nueva" options={{ title: t('tabs.share') }} />
      <Tabs.Screen name="mis-sitios" options={{ title: t('tabs.sites') }} />
      <Tabs.Screen name="noticias" options={{ title: t('tabs.news') }} />
    </Tabs>
    <CoffeeButton bottomOffset={barHeight} />
    </View>
  );
}
