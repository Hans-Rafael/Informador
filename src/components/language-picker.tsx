import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, List, Portal, RadioButton } from 'react-native-paper';

import { LANGUAGES, setLanguage, type LanguageCode } from '@/i18n';

/** Fila de ajustes que abre un diálogo para elegir el idioma de la app. */
export function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === i18n.language)?.label ?? LANGUAGES[0].label;

  return (
    <>
      <List.Item
        title={t('common.language')}
        description={current}
        left={(props) => <List.Icon {...props} icon="translate" />}
        onPress={() => setOpen(true)}
      />
      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>{t('common.language')}</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              value={i18n.language}
              onValueChange={(code) => {
                setLanguage(code as LanguageCode);
                setOpen(false);
              }}>
              {LANGUAGES.map((l) => (
                <RadioButton.Item key={l.code} label={l.label} value={l.code} />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}
