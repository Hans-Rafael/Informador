import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { Button, Icon, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/lib/auth';
import { COFFEE_LINKS, openCoffeeLink } from '@/lib/coffee';
import { remoteEnabled } from '@/lib/supabase';

const SIZE = 56;
const MARGIN = 8;
const APPBAR = 64; // alto aproximado de la barra superior: la taza no se arrastra por encima
const TAP_SLOP = 6; // un toque que se mueve menos que esto cuenta como toque, no como arrastre
const POSITION_KEY = 'infobarrio:cafe-posicion';

const BENEFITS = [
  'Tu alias y tu foto en las alertas que publicás',
  'Tus alertas y tu perfil en cualquier teléfono',
  'Recuperás todo si cambiás de teléfono',
];

type Spot = { x: number; y: number }; // fracciones 0-1 del área donde se puede mover

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

/**
 * Botón flotante de taza para quien todavía no tiene cuenta. Se puede arrastrar por la pantalla
 * (la posición se recuerda) y al tocarlo abre una hoja: crear la cuenta o invitar un café.
 */
export function CoffeeButton({ bottomOffset }: { bottomOffset: number }) {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isAnonymous } = useAuth();
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null); // null = todavía leyendo lo guardado

  // Área donde puede estar la taza: debajo de la barra superior y encima de la barra de pestañas.
  const bounds = useMemo(() => {
    if (!area) return null;
    const minY = insets.top + APPBAR;
    return { minX: MARGIN, maxX: area.width - SIZE - MARGIN, minY, maxY: area.height - bottomOffset - SIZE - MARGIN };
  }, [area, insets.top, bottomOffset]);

  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const current = useRef({ x: 0, y: 0 });
  const start = useRef({ x: 0, y: 0 });
  const boundsRef = useRef(bounds);
  boundsRef.current = bounds;

  useEffect(() => {
    AsyncStorage.getItem(POSITION_KEY)
      .then((raw) => {
        const saved = raw ? JSON.parse(raw) : null;
        const valid = saved && Number.isFinite(saved.x) && Number.isFinite(saved.y);
        // Por defecto: abajo a la izquierda, justo sobre la barra de pestañas.
        setSpot(valid ? { x: clamp(saved.x, 0, 1), y: clamp(saved.y, 0, 1) } : { x: 0, y: 1 });
      })
      .catch(() => setSpot({ x: 0, y: 1 }));
  }, []);

  // Coloca la taza cuando se conoce el área o cambia (p. ej. al girar el teléfono).
  useEffect(() => {
    if (!bounds || !spot) return;
    const x = bounds.minX + spot.x * (bounds.maxX - bounds.minX);
    const y = bounds.minY + spot.y * (bounds.maxY - bounds.minY);
    current.current = { x, y };
    pan.setValue({ x, y });
  }, [bounds, spot, pan]);

  const openRef = useRef(() => setOpen(true));
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          start.current = { ...current.current };
        },
        onPanResponderMove: (_, g) => {
          const b = boundsRef.current;
          if (!b) return;
          const x = clamp(start.current.x + g.dx, b.minX, b.maxX);
          const y = clamp(start.current.y + g.dy, b.minY, b.maxY);
          current.current = { x, y };
          pan.setValue({ x, y });
        },
        onPanResponderRelease: (_, g) => {
          const b = boundsRef.current;
          if (Math.abs(g.dx) < TAP_SLOP && Math.abs(g.dy) < TAP_SLOP) {
            openRef.current();
            return;
          }
          if (!b) return;
          const next = {
            x: b.maxX > b.minX ? (current.current.x - b.minX) / (b.maxX - b.minX) : 0,
            y: b.maxY > b.minY ? (current.current.y - b.minY) / (b.maxY - b.minY) : 1,
          };
          AsyncStorage.setItem(POSITION_KEY, JSON.stringify(next)).catch(() => {});
        },
      }),
    [pan],
  );

  // Solo con servidor y con la sesión anónima ya confirmada (nunca mientras se decide quién es el usuario).
  if (!remoteEnabled || !user || !isAnonymous) return null;

  return (
    <>
      <View
        pointerEvents="box-none"
        style={StyleSheet.absoluteFill}
        onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {bounds && spot && (
          <Animated.View
            {...responder.panHandlers}
            accessible
            accessibilityRole="button"
            accessibilityLabel="Crear cuenta o invitar un café"
            onAccessibilityTap={() => setOpen(true)}
            style={[
              styles.fab,
              { backgroundColor: theme.colors.tertiaryContainer, transform: pan.getTranslateTransform() },
            ]}
          >
            <Icon source="coffee" size={28} color={theme.colors.onTertiaryContainer} />
          </Animated.View>
        )}
      </View>

      <Modal visible={open} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Cerrar" />
        <View style={[styles.sheet, { backgroundColor: theme.colors.elevation.level3, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.handle, { backgroundColor: theme.colors.outlineVariant }]} />

          <Text variant="titleLarge">Creá tu cuenta (gratis)</Text>
          <View style={styles.benefits}>
            {BENEFITS.map((text) => (
              <View key={text} style={styles.benefit}>
                <Icon source="check-circle-outline" size={20} color={theme.colors.primary} />
                <Text variant="bodyMedium" style={styles.benefitText}>
                  {text}
                </Text>
              </View>
            ))}
          </View>
          <Button
            mode="contained"
            icon="account-plus-outline"
            onPress={() => {
              setOpen(false);
              router.push('/cuenta');
            }}
          >
            Crear mi cuenta
          </Button>

          <View style={[styles.separator, { backgroundColor: theme.colors.outlineVariant }]} />

          <Text variant="titleLarge">Invitame un café (opcional)</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            InfoBarrio es un proyecto personal y gratuito. Si te sirve, podés ayudarme a mantenerlo.
          </Text>
          <View style={styles.coffeeActions}>
            {COFFEE_LINKS.map((link) => (
              <Button key={link.id} mode="outlined" icon={link.icon} onPress={() => openCoffeeLink(link.url)}>
                {link.label}
              </Button>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { paddingHorizontal: 24, paddingTop: 12, gap: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginBottom: 4 },
  benefits: { gap: 8 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  benefitText: { flex: 1 },
  separator: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  coffeeActions: { gap: 8 },
});
