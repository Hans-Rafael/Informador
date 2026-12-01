import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

type Tab = { key: string; name: string; label: string; icons: [focused: string, unfocused: string] };

type Props = {
  tabs: Tab[];
  activeIndex: number;
  /** Nombre de la pestaña que se destaca como acción principal (botón central elevado). */
  highlight: string;
  bottomInset: number;
  onPress: (tab: Tab) => void;
  onHeight: (height: number) => void;
};

// Logo de la app (pin + casa + ondas) con margen transparente: se amplía para que llene el círculo.
const LOGO = require('../../assets/images/android-icon-foreground.png');
const LOGO_SCALE = 1.65;
const RAISED = 48; // diámetro del botón central
const LIFT = 16; // cuánto sobresale por encima de la barra

/**
 * Barra de pestañas con relieve: esquinas superiores redondeadas, sombra, píldora en la pestaña
 * activa y un botón central elevado para la acción principal (Compartir).
 */
export function TabBar({ tabs, activeIndex, highlight, bottomInset, onPress, onHeight }: Props) {
  const theme = useTheme();

  return (
    <View
      onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
      style={[styles.wrapper, { paddingBottom: Math.max(bottomInset, 8) }]}
    >
    <View
      style={[
        styles.bar,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant, borderBottomColor: theme.dark ? '#B7C2C4' : '#3A4144', shadowColor: '#000' },
      ]}
    >
      {/* Mitad superior más clara: la barra parece inclinada hacia abajo, con el borde superior más alto. */}
      <View pointerEvents="none" style={[styles.barLight, { backgroundColor: theme.dark ? '#FFFFFF14' : '#FFFFFFA6' }]} />
      {tabs.map((tab, index) => {
        const focused = index === activeIndex;
        const [on, off] = tab.icons;

        if (tab.name === highlight) {
          return (
            <Pressable
              key={tab.key}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
              onPress={() => onPress(tab)}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
            >
              <View
                style={[
                  styles.raised,
                  {
                    backgroundColor: theme.colors.primary,
                    borderColor: theme.colors.background,
                    shadowColor: theme.colors.primary,
                  },
                ]}
              >
                <View style={styles.logoClip}>
                  <Image source={LOGO} style={styles.logo} contentFit="contain" />
                </View>
                {/* Insignia "+": deja claro que este botón sirve para publicar. */}
                <View style={[styles.badge, { backgroundColor: theme.colors.tertiary, borderColor: theme.colors.background }]}>
                  <Icon source="plus" size={12} color={theme.colors.onTertiary} />
                </View>
              </View>
              <Text variant="labelMedium" style={[styles.raisedLabel, { color: theme.colors.primary }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {tab.label}
              </Text>
            </Pressable>
          );
        }

        return (
          <Pressable
            key={tab.key}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            onPress={() => onPress(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
          >
            {/* Todas las pestañas llevan su "botón" tonal para que se note que se tocan; la activa se destaca. */}
            <View
              style={[
                styles.pill,
                {
                  // Colores sólidos y borde visible en todo el contorno: se lee como un botón.
                  backgroundColor: focused ? theme.colors.primaryContainer : theme.colors.secondaryContainer,
                  borderColor: focused ? theme.colors.primary : theme.dark ? '#B7C2C4' : '#3A4144',
                },
              ]}
            >
              <View pointerEvents="none" style={[styles.pillLight, { backgroundColor: theme.dark ? '#FFFFFF1F' : '#FFFFFF73' }]} />
              <Icon
                source={focused ? on : off}
                size={24}
                color={focused ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant}
              />
            </View>
            <Text
              variant="labelMedium"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={{
                fontSize: 11,
                lineHeight: 14,
                textAlign: 'center',
                color: focused ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
                fontWeight: focused ? '700' : '500',
              }}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // La barra flota con márgenes y esquinas muy redondeadas, como una pastilla.
  wrapper: { paddingHorizontal: 12, paddingTop: LIFT },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: 8,
    paddingBottom: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderBottomWidth: 4,
    elevation: 10,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.9 },
  barLight: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  pillLight: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%' },
  item: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52 },
  // Botón rectangular con relieve: la parte de arriba clara y un borde inferior más oscuro.
  pill: { width: 56, height: 38, borderRadius: 9, borderWidth: 1.5, borderBottomWidth: 4, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  raised: {
    width: RAISED,
    height: RAISED,
    borderRadius: RAISED / 2,
    borderWidth: 4,
    marginTop: -LIFT - 6,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  logoClip: { width: RAISED - 8, height: RAISED - 8, borderRadius: (RAISED - 8) / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  logo: { width: (RAISED - 8) * LOGO_SCALE, height: (RAISED - 8) * LOGO_SCALE },
  badge: { position: 'absolute', right: -7, bottom: -5, width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  raisedLabel: { fontWeight: '700', marginTop: 2, fontSize: 11, lineHeight: 14, textAlign: 'center' },
});
