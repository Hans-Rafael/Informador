import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';

const HEIGHT = 52;
const LIP = 5; // grosor del "borde" inferior que da el efecto de relieve
const RADIUS = 14;
const STEPS = 40; // franjas con las que se imita el degradado (sin librerías nativas)

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** Colores de izquierda a derecha: interpola entre los de `colors`; `shade` < 1 los oscurece. */
function palette(colors: readonly string[], shade: number): string[] {
  const stops = colors.map(toRgb);
  return Array.from({ length: colors.length === 1 ? 1 : STEPS }, (_, i) => {
    if (stops.length === 1) return toHex(stops[0].map((v) => v * shade));
    const t = (i / (STEPS - 1)) * (stops.length - 1);
    const a = Math.min(Math.floor(t), stops.length - 2);
    const mixed = stops[a].map((v, k) => v + (stops[a + 1][k] - v) * (t - a));
    return toHex(mixed.map((v) => v * shade));
  });
}

function Fill({ colors }: { colors: string[] }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={styles.strips}>
        {colors.map((color, i) => (
          <View key={i} style={{ flex: 1, backgroundColor: color }} />
        ))}
      </View>
    </View>
  );
}

type Props = {
  label: string;
  icon: string;
  /** Un color = liso; dos o más = degradado de izquierda a derecha. */
  colors: readonly string[];
  textColor: string;
  onPress: () => void;
};

/** Botón rectangular con relieve: se ve "levantado" y se hunde al presionarlo. */
export function CoffeeLinkButton({ label, icon, colors, textColor, onPress }: Props) {
  const [pressed, setPressed] = useState(false);
  const face = useMemo(() => palette(colors, 1), [colors]);
  const lip = useMemo(() => palette(colors, 0.68), [colors]);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessibilityRole="link"
      accessibilityLabel={`Abrir ${label}`}
    >
      <View style={[styles.outer, !pressed && styles.raised]}>
        <View style={[styles.layer, styles.lip, { top: LIP }]}>
          <Fill colors={lip} />
        </View>
        <View style={[styles.layer, styles.face, { transform: [{ translateY: pressed ? LIP - 1 : 0 }] }]}>
          <Fill colors={face} />
          <View style={styles.content}>
            <Icon source={icon} size={22} color={textColor} />
            <Text variant="titleMedium" style={[styles.label, { color: textColor }]}>
              {label}
            </Text>
            <Icon source="open-in-new" size={20} color={textColor} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outer: { height: HEIGHT + LIP, borderRadius: RADIUS },
  raised: {
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  layer: { position: 'absolute', left: 0, right: 0, borderRadius: RADIUS, overflow: 'hidden' },
  lip: { bottom: 0 },
  face: { top: 0, height: HEIGHT },
  strips: { flex: 1, flexDirection: 'row' },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  label: { flex: 1, fontWeight: '700' },
});
