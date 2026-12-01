import i18n from '@/i18n';

import type { CategoryId, ReportKind, SiteType } from './types';

// `color` para pines y fondos; `onDark` es el tono claro para texto sobre fondos oscuros.
type CategoryInfo = { id: CategoryId; icon: string; color: string; onDark: string };

// Colores por importancia (Customer Journey, "Oportunidades"): rojo peligroso, verde recreacional.
export const CATEGORIES: CategoryInfo[] = [
  { id: 'seguridad', icon: 'shield-alert', color: '#D32F2F', onDark: '#FF8A80' },
  { id: 'transito', icon: 'car', color: '#F57C00', onDark: '#FFB74D' },
  { id: 'servicios', icon: 'pipe-leak', color: '#1976D2', onDark: '#90CAF9' },
  { id: 'cultura', icon: 'palette', color: '#388E3C', onDark: '#A5D6A7' },
  { id: 'comercio', icon: 'storefront', color: '#7B1FA2', onDark: '#E1BEE7' },
];

export function getCategory(id: CategoryId): CategoryInfo {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

/** Nombre de la categoría en el idioma actual. Los componentes deben usar useTranslation() para redibujarse al cambiar de idioma. */
export function categoryLabel(id: CategoryId): string {
  return i18n.t(`categories.${id}`);
}

export function categoryTextColor(id: CategoryId, dark: boolean): string {
  const category = getCategory(id);
  return dark ? category.onDark : category.color;
}

export const SITE_TYPES: Record<SiteType, { icon: string }> = {
  casa: { icon: 'home' },
  trabajo: { icon: 'briefcase' },
  interes: { icon: 'star' },
};

export const RADIUS_OPTIONS = [500, 1000, 3000, 10000];

// Tipos de reporte (los entiende el servidor). La clave de traducción es la de `reasons.*`.
export const REPORT_KINDS: { kind: ReportKind; key: 'fake' | 'offensive' | 'spam' | 'location' }[] = [
  { kind: 'falsa', key: 'fake' },
  { kind: 'ofensivo', key: 'offensive' },
  { kind: 'spam', key: 'spam' },
  { kind: 'ubicacion', key: 'location' },
];

// Umbrales de moderación comunitaria.
export const VALIDATED_THRESHOLD = 3;
// Cuánto vive una alerta según su categoría. Mismos plazos que supabase/retention.sql.
const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS: Record<CategoryId, number> = {
  seguridad: 2,
  transito: 2,
  comercio: 3,
  cultura: 7,
  servicios: 3,
};

export function retentionMs(category: CategoryId): number {
  return (RETENTION_DAYS[category] ?? 3) * DAY_MS;
}

export function noReports(): Record<ReportKind, number> {
  return { falsa: 0, ofensivo: 0, spam: 0, ubicacion: 0 };
}

// Ofensivo: se oculta con pocos reportes. Falso + spam: hacen falta más reportes que validaciones.
// Ubicación incorrecta no oculta. Mismas reglas que la vista alerts_feed (supabase/schema.sql).
export const HIDDEN_OFFENSIVE_THRESHOLD = 2;
export const HIDDEN_REPORTS_THRESHOLD = 3;
