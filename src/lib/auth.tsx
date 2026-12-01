import { isAuthError, type User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { disablePushRegistration, ensureUser, fetchProfile, restorePushRegistration, type Profile } from './remote';
import { supabase } from './supabase';

/** 'registro' convierte la sesión anónima en cuenta; 'ingreso' entra a una cuenta que ya existe. */
export type AuthMode = 'registro' | 'ingreso';

type Auth = {
  /** null mientras no hay sesión (o en modo local, sin servidor). */
  user: User | null;
  isAnonymous: boolean;
  isRegistered: boolean;
  /** Alias y foto de la cuenta; null mientras carga (o si no hay cuenta registrada). */
  profile: Profile | null;
  setProfile: (profile: Profile) => void;
  /** Vuelve a bajar el perfil. Lanza el error si falla. */
  reloadProfile: () => Promise<void>;
  /**
   * Envía el código al email. Devuelve 'verificado' si el servidor no pide confirmarlo.
   * Lanza el error de Supabase: mostrarlo con authErrorMessage.
   */
  sendCode: (mode: AuthMode, email: string) => Promise<'enviado' | 'verificado'>;
  confirmCode: (mode: AuthMode, email: string, code: string) => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

function client() {
  if (!supabase) throw new Error('Supabase no está configurado');
  return supabase;
}

async function sendCode(mode: AuthMode, email: string) {
  const sb = client();
  if (mode === 'ingreso') {
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) throw error;
    return 'enviado';
  }
  // Registro: se agrega el email al usuario anónimo, que conserva su id (y por lo tanto sus alertas).
  if (!(await ensureUser())) throw new Error('Sin sesión');
  const { data, error } = await sb.auth.updateUser({ email });
  if (error) throw error;
  if (data.user.email !== email) return 'enviado';
  await sb.auth.refreshSession();
  return 'verificado';
}

async function confirmCode(mode: AuthMode, email: string, token: string) {
  const sb = client();
  if (mode === 'registro') {
    const { error } = await sb.auth.verifyOtp({ email, token, type: 'email_change' });
    if (error) throw error;
    // El token nuevo ya no lleva la marca de anónimo, que las reglas del servidor pueden consultar.
    await sb.auth.refreshSession();
    return;
  }
  // Al cambiar de usuario, el anterior no debe seguir recibiendo avisos en este teléfono. Hay que
  // hacerlo antes, con su sesión todavía activa; si el código falla, se deshace.
  const { data } = await sb.auth.getSession();
  const pushWasOn = data.session
    ? await sb
        .from('push_tokens')
        .select('enabled')
        .eq('user_id', data.session.user.id)
        .maybeSingle()
        .then((r) => r.data?.enabled === true)
    : false;
  if (pushWasOn) await disablePushRegistration();
  const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
  if (error) {
    if (pushWasOn) await restorePushRegistration().catch(() => {});
    throw error;
  }
}

const MESSAGES: Record<string, string> = {
  email_exists: 'Ese email ya tiene una cuenta.',
  email_address_invalid: 'Revisá el email: no parece válido.',
  validation_failed: 'Revisá los datos ingresados.',
  otp_disabled: 'No hay ninguna cuenta con ese email.',
  otp_expired: 'El código es incorrecto o venció. Podés pedir uno nuevo.',
  over_email_send_rate_limit: 'Se enviaron demasiados correos. Esperá un rato e intentá de nuevo.',
  over_request_rate_limit: 'Demasiados intentos. Esperá un momento.',
  email_address_not_authorized: 'El servidor no puede enviar correos a esa dirección todavía.',
  manual_linking_disabled: 'El registro no está habilitado en el servidor.',
};

export function authErrorMessage(error: unknown): string {
  return (
    (isAuthError(error) && error.code && MESSAGES[error.code]) ||
    'No pudimos completar la operación. Revisá tu conexión e intentá de nuevo.'
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!supabase) return;
    // Emite la sesión guardada al suscribirse. No llamar a Supabase dentro de este callback.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const isAnonymous = user?.is_anonymous === true;
  const isRegistered = user !== null && !isAnonymous;
  const registeredId = isRegistered ? user.id : null;
  const currentId = useRef(registeredId);
  currentId.current = registeredId;

  const reloadProfile = useCallback(async () => {
    if (!registeredId) return;
    const loaded = await fetchProfile(registeredId);
    // Si mientras tanto se cambió de cuenta, esta respuesta ya no corresponde.
    if (currentId.current === registeredId) setProfile(loaded);
  }, [registeredId]);

  useEffect(() => {
    setProfile(null);
    reloadProfile().catch(() => {});
  }, [reloadProfile]);

  const auth: Auth = { user, isAnonymous, isRegistered, profile, setProfile, reloadProfile, sendCode, confirmCode };

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return auth;
}
