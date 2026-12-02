# Ficha de Google Play (InfoBarrio)

Todo lo que se pega en Play Console. Los textos están en `listing.json` (es-419, en-US, pt-BR, hi-IN; el hindi es un borrador sin revisión nativa).

| Qué | Archivo | Requisito de Play |
| --- | --- | --- |
| Icono | `graphics/icono-512.png` | 512×512, PNG |
| Imagen destacada | `graphics/imagen-destacada-1024x500.png` | 1024×500 |
| Capturas de teléfono | `screenshots/*.png` (5) | 720×1440 (lado largo ≤ 2× el corto), mínimo 2 |

Las capturas están en español; sirven para todos los idiomas. Para cada idioma se pueden subir otras en Play Console, si más adelante se hacen.

## Datos de la ficha
- **Categoría:** Noticias y revistas. **Gratuita**, sin anuncios ni compras dentro de la app.
- **Contacto:** apk.infobarrio@yahoo.com · **Sitio:** https://hans-rafael.dev/Informador/
- **Política de privacidad:** https://hans-rafael.dev/Informador/privacidad.html
- **Eliminación de cuenta (web):** https://hans-rafael.dev/Informador/eliminar-cuenta.html

## Formulario «Seguridad de los datos»
Cifrado en tránsito: **sí**. Eliminación de datos: **sí** (en la app y en la web). No se comparten datos con terceros para publicidad.

| Dato | Recopilado | Compartido | Obligatorio | Uso |
| --- | --- | --- | --- | --- |
| Ubicación aproximada | Sí | No | No | Funcionalidad de la app |
| Ubicación precisa | Sí | No | No | Funcionalidad de la app (solo en primer plano) |
| Dirección de correo | Sí | No | No (solo con cuenta) | Gestión de la cuenta |
| Fotos | Sí | No | No | Funcionalidad de la app (las que publicas) |
| Nombre de usuario / alias | Sí | No | No | Funcionalidad de la app |
| Contenido generado por usuarios | Sí | No | No | Funcionalidad de la app |
| Identificadores de usuario | Sí | No | Sí | Funcionalidad de la app |
| Identificadores del dispositivo (token de notificaciones) | Sí | No | No | Funcionalidad de la app |

Servicios que procesan datos en nombre de la app (no cuentan como «compartir»): Supabase, Expo/Firebase (notificaciones), Brevo (correo del código).

## Clasificación de contenido (IARC)
Declara **contenido generado por usuarios** y **uso de ubicación**. Sin violencia, sin contenido sexual, sin juegos de azar. Resultado esperado: apta para todo público con aviso de interacción entre usuarios y ubicación compartida.

## Otras declaraciones
- **Público objetivo:** mayores de 13 años (no dirigida a menores).
- **Anuncios:** no. **Permisos sensibles:** ninguno (ubicación solo en primer plano).
- **Contenido de usuarios:** moderación con reportes por tipo, validación entre vecinos y normas que se aceptan antes de publicar.
- **Cuenta de prueba para el revisor:** no hace falta, la app funciona sin iniciar sesión.

## Compilación de producción (EAS)
Genera un `.aab`. Requiere, una sola vez, estas variables en el entorno `production` de EAS:

```bash
pnpm exec eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value https://TU-PROYECTO.supabase.co --visibility plaintext
pnpm exec eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value tu-clave-publica --visibility plaintext
pnpm exec eas env:create --environment production --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive
pnpm exec eas build -p android --profile production
```

La primera vez, EAS crea y guarda la clave de firma. Con **Play App Signing**, Google guarda la clave definitiva y la tuya queda como clave de subida.
