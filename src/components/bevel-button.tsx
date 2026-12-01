import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

type Props = {
  icon: string;
  label?: string;
  onPress: () => void;
  accessibilityLabel: string;
  active?: boolean;
};

/** Botón rectangular con relieve (brillo arriba, borde inferior oscuro), a juego con la barra de pestañas. */
export function BevelButton({ icon, label, onPress, accessibilityLabel, active = false }: Props) {
  const theme = useTheme();
  const border = active ? theme.colors.primary : theme.dark ? '#B7C2C4' : '#3A4144';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: active ? theme.colors.primaryContainer : theme.colors.secondaryContainer,
          borderColor: border,
        },
        pressed && styles.pressed,
      ]}
    >
      <View pointerEvents="none" style={[styles.light, { backgroundColor: theme.dark ? '#FFFFFF1F' : '#FFFFFF73' }]} />
      <Icon source={icon} size={22} color={theme.colors.onSecondaryContainer} />
      {label ? (
        <Text variant="labelLarge" style={{ color: theme.colors.onSecondaryContainer, fontWeight: '700' }}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 44,
    height: 40,
    paddingHorizontal: 10,
    marginHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    overflow: 'hidden',
  },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.9 },
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%' },
});
