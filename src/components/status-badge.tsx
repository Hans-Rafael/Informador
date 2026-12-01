import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';

import { isValidated } from '@/lib/store';
import type { Alert } from '@/lib/types';

type Status = { icon: string; label: string; color: string };

// Una alerta reportada (aún visible; se oculta según el tipo de reporte) pesa más que su estado de validación.
export function alertStatus(alert: Alert): Status {
  const reported = Object.values(alert.reports).reduce((sum, n) => sum + n, 0);
  if (reported > 0) return { icon: 'eye', label: 'reported', color: '#C62828' };
  if (isValidated(alert)) return { icon: 'check-decagram', label: 'validated', color: '#2E7D32' };
  return { icon: 'check-decagram-outline', label: 'unvalidated', color: '#B26A00' };
}

export function StatusBadge({ alert, size = 14 }: { alert: Alert; size?: number }) {
  const { t } = useTranslation();
  const { icon, label, color } = alertStatus(alert);
  return (
    <View style={styles.badge}>
      <Icon source={icon} size={size} color={color} />
      <Text variant="labelSmall" style={{ color, fontWeight: '600' }}>
        {t(`status.${label}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
