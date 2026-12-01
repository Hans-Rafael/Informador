import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BevelButton } from '@/components/bevel-button';

type Props = {
  title?: string;
  /** Título personalizado (por ejemplo, con el alias debajo). Reemplaza a `title`. */
  titleNode?: ReactNode;
  onBack?: () => void;
  backIcon?: 'arrow-left' | 'close';
  backLabel?: string;
  /** Acciones a la derecha. */
  children?: ReactNode;
};

/** Barra superior común: título en negrita, botones con relieve y un filo turquesa abajo. */
export function AppHeader({ title, titleNode, onBack, backIcon = 'arrow-left', backLabel = '', children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.header,
        {
          paddingTop: insets.top,
          backgroundColor: theme.colors.elevation.level2,
          borderBottomColor: theme.colors.primary,
        },
      ]}
    >
      <View style={styles.row}>
        {onBack && <BevelButton icon={backIcon} onPress={onBack} accessibilityLabel={backLabel} />}
        <View style={styles.title}>
          {titleNode ?? (
            <Text variant="titleLarge" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.titleText, { color: theme.colors.onSurface }]}>
              {title}
            </Text>
          )}
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 2,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  title: { flex: 1, minWidth: 0, paddingHorizontal: 8 },
  titleText: { fontWeight: '800', fontSize: 18, lineHeight: 24 },
});
