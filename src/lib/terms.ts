import AsyncStorage from '@react-native-async-storage/async-storage';

// Si cambian las normas de forma importante, sube la versión: se volverán a pedir.
const KEY = 'infobarrio:normas-v1';

/** Páginas públicas (GitHub Pages con el dominio propio de la cuenta; carpeta docs/ del repositorio). */
export const PRIVACY_URL = 'https://hans-rafael.dev/Informador/privacidad.html';

export const DELETE_ACCOUNT_URL = 'https://hans-rafael.dev/Informador/eliminar-cuenta.html';

export async function hasAcceptedTerms(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === 'ok';
  } catch {
    return false;
  }
}

export async function acceptTerms(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, 'ok');
  } catch {
    // Si no se pudo guardar, se vuelve a pedir la próxima vez: no se bloquea la publicación.
  }
}
