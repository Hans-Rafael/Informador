import { RADIUS_OPTIONS } from './categories';
import { AVATAR_BUCKET, IMAGE_BUCKET, supabase } from './supabase';
import type { Alert, CategoryId, Coords, ReportKind, ReputationLevel } from './types';

// Capa de acceso a Supabase. Solo se usa si hay claves (ver supabase.ts); el estado de la app
// vive en store.tsx y llama a estas funciones.

type FeedRow = {
  id: string;
  user_id: string;
  category: CategoryId;
  title: string;
  description: string;
  image_path: string | null;
  latitude: number;
  longitude: number;
  author_name: string;
  created_at: string;
  validations?: number;
  reports_falsa?: number;
  reports_ofensivo?: number;
  reports_spam?: number;
  reports_ubicacion?: number;
};

export type NewAlert = Pick<Alert, 'category' | 'title' | 'description' | 'imageUri' | 'coords'>;

function client() {
  if (!supabase) throw new Error('Supabase no está configurado');
  return supabase;
}

let pendingUser: Promise<string | null> | null = null;

/** Usuario de la sesión actual; si no hay ninguna, crea una anónima (sin registro). Devuelve su id. */
export function ensureUser(): Promise<string | null> {
  // Las llamadas simultáneas comparten el resultado: así no se crean dos usuarios anónimos.
  pendingUser ??= (async () => {
    const sb = client();
    const { data, error: sessionError } = await sb.auth.getSession();
    if (data.session) return data.session.user.id;
    // Si hay una sesión guardada que no se pudo renovar, no se reemplaza por una anónima.
    if (sessionError) return null;
    const { data: anon, error } = await sb.auth.signInAnonymously();
    return error || !anon.user ? null : anon.user.id;
  })().finally(() => {
    pendingUser = null;
  });
  return pendingUser;
}

function toAlert(row: FeedRow, userId: string, contributions: number, level?: ReputationLevel): Alert {
  const mine = row.user_id === userId;
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    description: row.description,
    imageUri: row.image_path
      ? client().storage.from(IMAGE_BUCKET).getPublicUrl(row.image_path).data.publicUrl
      : undefined,
    coords: { latitude: row.latitude, longitude: row.longitude },
    createdAt: Date.parse(row.created_at),
    author: { name: mine ? 'Vos' : row.author_name, contributions, level: mine ? undefined : level },
    authorId: row.user_id,
    validations: row.validations ?? 0,
    reports: {
      falsa: row.reports_falsa ?? 0,
      ofensivo: row.reports_ofensivo ?? 0,
      spam: row.reports_spam ?? 0,
      ubicacion: row.reports_ubicacion ?? 0,
    },
    mine,
  };
}

/** Alertas recientes dentro del cuadro que abarca el radio máximo; el filtro fino por radio es local. */
export async function fetchAlerts(center: Coords, userId: string): Promise<Alert[]> {
  const meters = Math.max(...RADIUS_OPTIONS) * 1.05;
  const dLat = meters / 111320;
  const dLng = meters / (111320 * Math.max(Math.cos((center.latitude * Math.PI) / 180), 0.01));
  const { data, error } = await client()
    .from('alerts_feed')
    .select('*')
    .gte('latitude', center.latitude - dLat)
    .lte('latitude', center.latitude + dLat)
    .gte('longitude', center.longitude - dLng)
    .lte('longitude', center.longitude + dLng)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  const rows = data as FeedRow[];
  const perAuthor = new Map<string, number>();
  rows.forEach((r) => perAuthor.set(r.user_id, (perAuthor.get(r.user_id) ?? 0) + 1));
  const levels = await fetchReputation(rows.map((r) => r.author_name));
  return rows.map((r) => toAlert(r, userId, perAuthor.get(r.user_id) ?? 1, levels.get(r.author_name.trim().toLowerCase())));
}

/** Nivel de reputación por alias (vista author_reputation). Si falla, las alertas se muestran sin insignia. */
async function fetchReputation(names: string[]): Promise<Map<string, ReputationLevel>> {
  const keys = [...new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean))];
  const out = new Map<string, ReputationLevel>();
  if (keys.length === 0) return out;
  const { data, error } = await client().from('author_reputation').select('alias_key, level').in('alias_key', keys);
  if (error || !data) return out;
  for (const r of data as { alias_key: string; level: ReputationLevel }[]) out.set(r.alias_key, r.level);
  return out;
}

/** Lo que ya validaste y reportaste (las reglas RLS solo devuelven tus propias filas). */
export async function fetchMyVotes(): Promise<{ validatedIds: string[]; reportedIds: string[] }> {
  const sb = client();
  const [v, r] = await Promise.all([
    sb.from('validations').select('alert_id'),
    sb.from('reports').select('alert_id'),
  ]);
  if (v.error) throw v.error;
  if (r.error) throw r.error;
  return {
    validatedIds: v.data.map((x) => x.alert_id as string),
    reportedIds: r.data.map((x) => x.alert_id as string),
  };
}

async function uploadImage(uri: string, userId: string, bucket = IMAGE_BUCKET): Promise<string> {
  const png = uri.toLowerCase().endsWith('.png');
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${png ? 'png' : 'jpg'}`;
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await client()
    .storage.from(bucket)
    .upload(path, body, { contentType: png ? 'image/png' : 'image/jpeg' });
  if (error) throw error;
  return path;
}

export async function publishRemote(input: NewAlert, userId: string): Promise<Alert> {
  const imagePath = input.imageUri ? await uploadImage(input.imageUri, userId) : null;
  const { data, error } = await client()
    .from('alerts')
    .insert({
      category: input.category,
      title: input.title,
      description: input.description,
      image_path: imagePath,
      latitude: input.coords.latitude,
      longitude: input.coords.longitude,
    })
    .select()
    .single();
  if (error) throw error;
  return toAlert(data as FeedRow, userId, 1);
}

// 23505 = clave duplicada: ya habías votado desde otro momento; no es un error para el usuario.
const DUPLICATE = '23505';

export async function validateRemote(alertId: string) {
  const { error } = await client().from('validations').insert({ alert_id: alertId });
  if (error && error.code !== DUPLICATE) throw error;
}

export async function reportRemote(alertId: string, kind: ReportKind) {
  const { error } = await client().from('reports').insert({ alert_id: alertId, kind });
  if (error && error.code !== DUPLICATE) throw error;
}

// ───────────── Perfil y cuenta ─────────────

export type Profile = { alias: string; avatarPath: string | null };

export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await client()
    .from('profiles')
    .select('alias, avatar_path')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return { alias: data?.alias ?? '', avatarPath: data?.avatar_path ?? null };
}

async function upsertProfile(userId: string, fields: { alias?: string | null; avatar_path?: string }) {
  const { error } = await client()
    .from('profiles')
    .upsert({ user_id: userId, ...fields, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export const saveAlias = (userId: string, alias: string) =>
  upsertProfile(userId, { alias: alias.trim() || null });

export const avatarUrl = (path: string) => client().storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;

/** Sube el avatar nuevo y borra el anterior. Devuelve la ruta del nuevo. */
export async function saveAvatar(userId: string, uri: string, previous: string | null): Promise<string> {
  const path = await uploadImage(uri, userId, AVATAR_BUCKET);
  await upsertProfile(userId, { avatar_path: path });
  // Si no se puede borrar el anterior, no es un error para el usuario: se borra al eliminar la cuenta.
  if (previous) await client().storage.from(AVATAR_BUCKET).remove([previous]);
  return path;
}

/** Todas tus alertas, estén donde estén (las ocultas por reportes no figuran en la vista). */
export async function fetchMyAlerts(userId: string): Promise<Alert[]> {
  const { data, error } = await client()
    .from('alerts_feed')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  const rows = data as FeedRow[];
  return rows.map((r) => toAlert(r, userId, rows.length));
}

async function emptyFolder(bucket: string, folder: string) {
  const files = client().storage.from(bucket);
  let previous = '';
  for (;;) {
    const { data, error } = await files.list(folder, { limit: 100 });
    if (error) throw error;
    if (data.length === 0) return;
    const paths = data.map((f) => `${folder}/${f.name}`);
    // Sin permiso, Storage no devuelve error: simplemente no borra. Se corta para no repetir sin fin.
    if (paths.join() === previous) throw new Error('No se pudieron borrar los archivos');
    previous = paths.join();
    const removed = await files.remove(paths);
    if (removed.error) throw removed.error;
  }
}

/** Borra tus fotos y después tu usuario; el servidor elimina en cascada el resto de tus datos. */
export async function deleteAccountRemote(userId: string) {
  await emptyFolder(IMAGE_BUCKET, userId);
  await emptyFolder(AVATAR_BUCKET, userId);
  const { error } = await client().rpc('delete_own_account');
  if (error) throw error;
}

// ───────────── Notificaciones push ─────────────

// ~100 m de precisión: el servidor solo necesita saber la zona, no tu posición exacta.
const roundZone = (n: number) => Math.round(n * 1000) / 1000;

/** Guarda (o actualiza) el token de este dispositivo con su zona aproximada y su radio de aviso. */
export async function savePushRegistration(input: { token: string; center: Coords; radius: number }) {
  const { error } = await client()
    .from('push_tokens')
    .upsert({
      user_id: (await client().auth.getSession()).data.session?.user.id,
      token: input.token,
      latitude: roundZone(input.center.latitude),
      longitude: roundZone(input.center.longitude),
      radius_m: input.radius,
      enabled: true,
      updated_at: new Date().toISOString(),
    });
  if (error) throw error;
}

async function setPushRegistrationEnabled(enabled: boolean) {
  const userId = (await client().auth.getSession()).data.session?.user.id;
  if (!userId) return;
  const { error } = await client().from('push_tokens').update({ enabled }).eq('user_id', userId);
  if (error) throw error;
}

/** Deja de recibir avisos sin borrar el token (reactivarlo es solo volver a guardar). */
export const disablePushRegistration = () => setPushRegistrationEnabled(false);

/** Deshace disablePushRegistration (p. ej. si falla el cambio de cuenta). */
export const restorePushRegistration = () => setPushRegistrationEnabled(true);
