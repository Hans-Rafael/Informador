import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';

import { PRIVACY_URL } from '@/lib/terms';

type Props = { visible: boolean; onAccept: () => void; onCancel: () => void };

/** Normas de la comunidad: se aceptan una vez, antes de la primera publicación. */
export function TermsDialog({ visible, onAccept, onCancel }: Props) {
  const { t } = useTranslation();
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel}>
        <Dialog.Title>{t('terms.title')}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <Text variant="bodyMedium">{t('terms.intro')}</Text>
          {(['rule1', 'rule2', 'rule3', 'rule4'] as const).map((r) => (
            <Text key={r} variant="bodyMedium">
              {'•  '}
              {t(`terms.${r}`)}
            </Text>
          ))}
          <Button compact mode="text" icon="open-in-new" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} style={styles.link}>
            {t('terms.privacy')}
          </Button>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel}>{t('terms.cancel')}</Button>
          <Button mode="contained" onPress={onAccept}>
            {t('terms.accept')}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8 },
  link: { alignSelf: 'flex-start', marginLeft: -8 },
});
