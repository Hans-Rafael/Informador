import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  HelperText,
  IconButton,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { BevelButton } from '@/components/bevel-button';
import { AlertMap } from '@/components/alert-map';
import { TermsDialog } from '@/components/terms-dialog';
import { CATEGORIES, categoryLabel } from '@/lib/categories';
import { useStore } from '@/lib/store';
import { acceptTerms, hasAcceptedTerms } from '@/lib/terms';
import type { CategoryId, Coords } from '@/lib/types';

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 400;

export default function CompartirScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { location, publishAlert } = useStore();

  const [category, setCategory] = useState<CategoryId | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string>();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [picking, setPicking] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [draft, setDraft] = useState<Coords | null>(null);

  const errors = {
    category: !category,
    title: title.trim().length < 5,
    description: description.trim().length < 10,
  };
  const valid = !errors.category && !errors.title && !errors.description;

  async function pickImage(fromCamera: boolean) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setMessage(t('share.photoPermission'));
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: true };
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  async function publish() {
    setSubmitted(true);
    if (!valid || !category || publishing) return;
    // Las normas se aceptan una vez, antes de la primera publicación.
    if (!(await hasAcceptedTerms())) {
      setShowTerms(true);
      return;
    }
    setPublishing(true);
    let alert;
    try {
      alert = await publishAlert({
        category,
        title: title.trim(),
        description: description.trim(),
        imageUri,
        coords: coords ?? location,
      });
    } catch {
      setMessage(t('share.errPublish'));
      return;
    } finally {
      setPublishing(false);
    }
    setCategory(null);
    setTitle('');
    setDescription('');
    setImageUri(undefined);
    setCoords(null);
    setSubmitted(false);
    router.replace({ pathname: '/alerta/[id]', params: { id: alert.id } });
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader title={t('share.title')} onBack={() => router.back()} backIcon="close" backLabel={t('share.close')} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {t('share.intro')}
        </Text>

        <Text variant="titleSmall">{t('share.step1')}</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <BevelButton
              key={c.id}
              icon={c.icon}
              label={categoryLabel(c.id)}
              active={category === c.id}
              accessibilityLabel={categoryLabel(c.id)}
              onPress={() => setCategory(c.id)}
            />
          ))}
        </View>
        <HelperText type="error" visible={submitted && errors.category}>
          {t('share.pickCategory')}
        </HelperText>

        <Text variant="titleSmall">{t('share.step2')}</Text>
        <TextInput
          mode="outlined"
          label={t('share.titleLabel')}
          placeholder={t('share.titlePlaceholder')}
          value={title}
          onChangeText={setTitle}
          maxLength={TITLE_MAX}
          error={submitted && errors.title}
          right={<TextInput.Affix text={`${title.length}/${TITLE_MAX}`} />}
        />
        <HelperText type="error" visible={submitted && errors.title}>
          {t('share.titleError')}
        </HelperText>
        <TextInput
          mode="outlined"
          label={t('share.details')}
          placeholder={t('share.detailsPlaceholder')}
          value={description}
          onChangeText={setDescription}
          maxLength={DESCRIPTION_MAX}
          multiline
          numberOfLines={5}
          style={styles.textarea}
          error={submitted && errors.description}
        />
        <HelperText type={submitted && errors.description ? 'error' : 'info'} visible>
          {submitted && errors.description
            ? t('share.detailsError')
            : `${description.length}/${DESCRIPTION_MAX}`}
        </HelperText>

        <Text variant="titleSmall">{t('share.step3')}</Text>
        {imageUri ? (
          <View>
            <Image source={{ uri: imageUri }} style={styles.preview} contentFit="cover" />
            <IconButton
              icon="close"
              mode="contained"
              style={styles.removeImage}
              onPress={() => setImageUri(undefined)}
              accessibilityLabel={t('share.removeImage')}
            />
          </View>
        ) : (
          <View style={styles.row}>
            <Button mode="outlined" icon="camera" onPress={() => pickImage(true)} style={styles.flex}>
              {t('share.camera')}
            </Button>
            <Button mode="outlined" icon="image" onPress={() => pickImage(false)} style={styles.flex}>
              {t('share.gallery')}
            </Button>
          </View>
        )}

        <Text variant="titleSmall" style={styles.section}>{t('share.step4')}</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {coords ? t('share.locChosen') : t('share.locCurrent')}
        </Text>
        <View style={[styles.map, { borderColor: theme.colors.outlineVariant }]}>
          <AlertMap
            center={coords ?? location}
            radius={250}
            picked={coords ?? location}
            interactive={false}
          />
        </View>
        <Button
          mode="outlined"
          icon="map-marker-radius"
          onPress={() => {
            setDraft(coords ?? location);
            setPicking(true);
          }}
        >
          {coords ? t('share.changeLoc') : t('share.chooseLoc')}
        </Button>

        <Button
          mode="contained"
          icon="send"
          loading={publishing}
          disabled={publishing}
          onPress={publish}
          style={styles.publish}
          contentStyle={styles.publishContent}
        >
          {t('share.publish')}
        </Button>
      </ScrollView>

      <TermsDialog
        visible={showTerms}
        onCancel={() => setShowTerms(false)}
        onAccept={async () => {
          await acceptTerms();
          setShowTerms(false);
          publish();
        }}
      />

      <Modal visible={picking} animationType="slide" onRequestClose={() => setPicking(false)}>
        <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
          <AppHeader title={t('share.pickerTitle')} onBack={() => setPicking(false)} backIcon="close" backLabel={t('share.pickerCancel')} />
          <View style={styles.flex}>
            <AlertMap center={draft ?? location} radius={250} picked={draft ?? location} onPick={setDraft} />
          </View>
          <View style={[styles.pickerFooter, { paddingBottom: insets.bottom + 16 }]}>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t('share.pickerHint')}
            </Text>
            <Button
              mode="contained"
              icon="check"
              onPress={() => {
                setCoords(draft);
                setPicking(false);
              }}
            >
              {t('share.pickerConfirm')}
            </Button>
          </View>
        </View>
      </Modal>

      <Snackbar visible={!!message} onDismiss={() => setMessage('')} duration={3000}>
        {message}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 8, paddingBottom: 32 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginHorizontal: -4 },
  textarea: { minHeight: 120 },
  row: { flexDirection: 'row', gap: 12 },
  preview: { width: '100%', height: 200, borderRadius: 16 },
  removeImage: { position: 'absolute', top: 4, right: 4 },
  section: { marginTop: 16 },
  map: { height: 180, borderRadius: 16, overflow: 'hidden', borderWidth: 1 },
  publish: { marginTop: 16 },
  pickerFooter: { padding: 16, gap: 12 },
  publishContent: { paddingVertical: 6 },
});
