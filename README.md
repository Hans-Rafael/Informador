**🇪🇸 Español** · [🇬🇧 English](README.en.md)

# InfoBarrio

> **Tu ciudad, tu noticia.** Las noticias a tu alrededor: contribuí o recibilas.

InfoBarrio (nombre de trabajo: *Informador*) es una app móvil para enterarte de lo que pasa **a la vuelta de tu esquina** y contárselo a tus vecinos: cortes de calle, perros sueltos, ferias, promociones del barrio, cortes de servicios. Las alertas se ven en un mapa, se pueden **validar** entre vecinos y se pueden **reportar** si son falsas o inapropiadas.

El proyecto nace de un estudio de UX completo (investigación, benchmarking, proto-personas, card sorting, wireframes) y esta app es su MVP.

| Inicio | Alertas | Compartir | Mis sitios | Noticias |
| --- | --- | --- | --- | --- |
| <img src="docs/screenshots/inicio.png" alt="Inicio" width="160"> | <img src="docs/screenshots/alertas.png" alt="Alertas" width="160"> | <img src="docs/screenshots/compartir.png" alt="Compartir" width="160"> | <img src="docs/screenshots/mis-sitios.png" alt="Mis sitios" width="160"> | <img src="docs/screenshots/noticias.png" alt="Noticias" width="160"> |

## Descargar la app de prueba (Android)

Puedes probar InfoBarrio sin compilar nada instalando el APK de pruebas:

**[⬇️ Descargar InfoBarrio.apk](https://github.com/Hans-Rafael/Informador/releases/latest)** (Android 7.0 o superior, unos 103 MB; incluye español, inglés, portugués y hindi)

1. Abre el enlace desde tu teléfono y descarga `InfoBarrio.apk` desde la sección *Assets*.
2. Abre el archivo descargado. Si Android lo solicita, permite la instalación desde ese origen (navegador o gestor de archivos).
3. Pulsa **Instalar** y abre la app.

> [!NOTE]
> **Sobre el aviso de seguridad de Android.** Esta es una versión de pruebas (*beta*) distribuida fuera de Google Play. Por eso Android mostrará un mensaje como *"Este tipo de archivo puede dañar tu dispositivo"* o *"Google Play Protect no reconoce esta app"*. Es una advertencia estándar del sistema para cualquier aplicación que no proviene de una tienda oficial; **no indica que la app sea maliciosa**.
>
> Para mayor seguridad, descarga el APK solo desde este repositorio y no desde enlaces de terceros. El código fuente es público y puedes revisarlo o compilar el APK tú mismo (ver [Generar el APK](#generar-el-apk)). Una vez probada, puedes volver a desactivar la instalación desde orígenes desconocidos en los ajustes del teléfono.

## Qué incluye

| Funcionalidad del MVP | Estado |
| --- | --- |
| Mapa con geolocalización del usuario | ✅ |
| Alertas en el mapa, con color e ícono por categoría | ✅ |
| Editor de noticias (categoría, texto, foto y ubicación) | ✅ |
| Selección de categoría | ✅ |
| Filtros por categoría, fecha, cercanía, validadas y orden | ✅ |
| Validación de noticias entre vecinos | ✅ |
| Moderación y reporte de contenido, con reglas distintas por tipo de reporte | ✅ |
| Mis sitios (casa, trabajo y lugares de interés) | ✅ |
| Noticias locales de tu ciudad (Google Noticias y Bing Noticias) | ✅ |
| Alertas compartidas entre usuarios (Supabase, en tiempo real) | ✅ |
| Pantalla de bienvenida y aviso de sin conexión en el mapa | ✅ |
| Notificaciones push por radio | ✅ (requiere Firebase, ver `supabase/README.md`) |
| Reputación del informante por alias único (nivel «confiable» y «referente» según validaciones de cuentas registradas) | ✅ |
| Cuenta con email (código, sin contraseña), perfil con alias y foto, y eliminar la cuenta | ✅ |
| Idiomas: español, inglés, portugués y hindi (el hindi es un borrador pendiente de revisión nativa) | ✅ |

Sin configurar nada, la app funciona en **modo local**: los datos se guardan solo en el teléfono y hay alertas de ejemplo. Con las claves de Supabase puestas pasa sola a **modo servidor**.

## Pantallas

Siguen el mapa del sitio del estudio UX.

| Pantalla | Archivo | Qué hace |
| --- | --- | --- |
| Inicio | `src/app/(tabs)/index.tsx` | Mapa a pantalla completa y hoja inferior arrastrable "En esta zona" con radio ajustable |
| Alertas | `src/app/(tabs)/alertas.tsx` | Lista de alertas, chips de categoría y hoja de **Filtros** |
| Compartir | `src/app/compartir.tsx` | Editor de noticias (se abre desde la pestaña central) |
| Mis sitios | `src/app/(tabs)/mis-sitios.tsx` | Casa, trabajo y sitios de interés con sus alertas cercanas |
| Noticias | `src/app/(tabs)/noticias.tsx` | Titulares locales de tu ciudad, tomados de Google Noticias y Bing Noticias; se abren en el sitio del medio |
| Detalle | `src/app/alerta/[id].tsx` | Validar, reportar, compartir y ver al informante |
| Mi cuenta | `src/app/cuenta.tsx` | Crear la cuenta o ingresar con un código que llega por email |
| Perfil | `src/app/perfil.tsx` | Alias, foto, tus alertas y sitios, cerrar sesión, eliminar la cuenta e invitar un café |
| Bienvenida | `src/components/welcome.tsx` | Primer uso: explica la app y pide la ubicación |

## Tecnologías

- [React Native](https://reactnative.dev/) 0.86 con [Expo](https://expo.dev/) SDK 57 y [Expo Router](https://docs.expo.dev/router/introduction/)
- TypeScript
- [React Native Paper](https://callstack.github.io/react-native-paper/) (Material Design 3)
- Mapa: [Leaflet](https://leafletjs.com/) + OpenStreetMap dentro de un `WebView`: gratis y sin API key
- [Supabase](https://supabase.com/): base de datos Postgres, sesión anónima que se convierte en cuenta con email, almacenamiento de fotos y tiempo real
- pnpm como gestor de paquetes

## Estructura

```
src/
  app/            Pantallas y rutas (Expo Router)
  components/     Tarjetas, mapa, hoja inferior, chips, bienvenida…
  lib/
    store.tsx       Estado global, ubicación y persistencia local
    remote.ts       Acceso a Supabase (alertas, votos, fotos)
    supabase.ts     Cliente de Supabase (null si faltan las claves)
    connectivity.ts Comprobación de conexión para el mapa
    push.ts         Permiso y token de notificaciones
    categories.ts   Categorías, radios y umbrales
    theme.ts        Tema Material 3 claro y oscuro
supabase/
  schema.sql      Tablas, reglas de seguridad (RLS) e imágenes
  push.sql        Tokens y trigger de notificaciones por radio
  retention.sql   Caducidad de alertas por categoría (pg_cron)
  README.md       Puesta en marcha de Supabase
```

## Empezar

### Requisitos

- Node.js 20 o superior (probado con 22) y [pnpm](https://pnpm.io/) (`corepack enable`)
- Para compilar en tu PC: JDK 17 o superior (probado con 21) y el Android SDK
  (plataforma 36, build-tools 36.0.0 y NDK 27.1.12297006), con `ANDROID_HOME` configurado
- Un teléfono Android con **depuración USB** activada, o un emulador

### Instalar y ejecutar

```bash
pnpm install

# 1. Compila e instala la app de desarrollo en el teléfono conectado (la primera vez tarda unos minutos)
pnpm android

# 2. Arranca el servidor de JavaScript. Los cambios se ven al guardar (o con `r`)
adb reverse tcp:8081 tcp:8081
pnpm start --dev-client
```

El proyecto usa `expo-dev-client`, así que necesita esta *development build*: no basta con Expo Go. Mientras cambies solo código en `src/`, no hace falta volver a compilar. Si añades o cambias dependencias nativas, ejecuta de nuevo `pnpm android`.

Si Metro no ve un archivo nuevo, reinícialo limpiando la caché: `pnpm start --dev-client -c`.

### Conectar Supabase (datos compartidos)

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com), activa **Anonymous Sign-Ins** y ejecuta `supabase/schema.sql` en el SQL Editor. Los pasos detallados están en [`supabase/README.md`](supabase/README.md).
2. Crea un archivo `.env` en la raíz (no se sube a git):

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica
   ```

3. Reinicia Metro con `pnpm start --dev-client -c`: Expo lee el `.env` al arrancar.

La clave `anon`/*publishable* es pública por diseño y puede ir dentro de la app: la protección real son las reglas RLS de `schema.sql`. **Nunca** pongas la clave `service_role` en la app ni en el repositorio.

### Notificaciones push por radio

Cuando alguien publica una alerta, los teléfonos que la tienen dentro de su radio (menos el autor) reciben un aviso, y al tocarlo se abre la alerta. Se activan en la bienvenida o con el interruptor **Avisarme de alertas cercanas** de *Alertas → Filtros*. Se guarda solo una zona aproximada (~100 m), nunca la posición exacta.

Requisitos (todo gratuito):

1. **Supabase:** ejecutar `supabase/push.sql` en el SQL Editor (tabla de tokens y trigger de envío).
2. **Firebase:** crear un proyecto, registrar la app Android `com.hansgarcia.infobarrio` y poner el `google-services.json` en la raíz del proyecto (no se sube a git).
3. **EAS:** subir la clave de cuenta de servicio de Firebase con `pnpm exec eas credentials -p android` (FCM V1). **Es un secreto: no la subas a git.**
4. **Recompilar** la app una vez (`pnpm android`), porque `expo-notifications` es una librería nativa.

Los pasos detallados y cómo probarlo están al final de [`supabase/README.md`](supabase/README.md). Sin `google-services.json` la app compila igual, pero sin push; y hace falta un teléfono real, los emuladores no reciben notificaciones.

## Generar el APK

**En tu PC** (la opción más rápida; usa tu `.env` y deja la app instalada en el teléfono):

```bash
pnpm android --variant release
# APK: android/app/build/outputs/apk/release/app-release.apk
```

**En la nube con EAS Build** (para compartir un enlace de descarga):

```bash
pnpm exec eas login
# Una vez: darle las claves públicas a EAS (el .env local no llega a la nube)
pnpm exec eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value https://TU-PROYECTO.supabase.co --visibility plaintext
pnpm exec eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value tu-clave-publica --visibility plaintext

pnpm apk    # eas build -p android --profile preview
```

Para las notificaciones push, EAS también necesita el `google-services.json`, que no está en git. Entrégaselo como variable de archivo (una vez):

```bash
pnpm exec eas env:create --environment preview --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive
```

EAS construye con lo que hay en tu carpeta local. Con el plan gratuito, la cola puede tardar más de una hora. Si te falta algún indicador de `eas env:create`, mira `pnpm exec eas env:create --help`.

La versión final de tu PC lleva el JavaScript **dentro** del APK: no se actualiza sola. Cada vez que cambies código hay que volver a compilarla. El APK firmado con la clave de prueba sirve para testers, no para subirlo a Google Play.

## Decisiones de diseño

El estudio UX (en `Diseño UX-Informador`) guía la interfaz:

- **Home** con mapa arriba y hoja "En esta zona" abajo, como en los wireframes.
- **Barra inferior de 5 ítems**: Inicio, Alertas, Compartir (al centro), Mis sitios y Noticias.
- **Filtros dentro de Alertas**, como recomendó el card sorting.
- **Color de alerta por categoría** (rojo para seguridad, naranja para tránsito…), como proponía el user journey.
- **Nombre InfoBarrio**, elegido por los usuarios en la encuesta de naming.

## Moderación

Cada reporte lleva un tipo, y el tipo decide cuánto pesa:

| Tipo de reporte | Se oculta cuando… |
| --- | --- |
| Contenido ofensivo | hay **2** reportes, aunque tenga validaciones |
| Información falsa y spam | suman **3 o más** reportes **y** más reportes que validaciones |
| Ubicación incorrecta | nunca: la noticia puede ser cierta, solo se cuenta |

Así una noticia confirmada por varios vecinos no cae por unos pocos reportes, y un usuario no puede reportar más de 20 veces al día. La alerta se oculta, no se borra: queda para revisarla con la vista `alerts_reported` en el panel de Supabase, y la caducidad la elimina después.

## Caducidad de las alertas

Una noticia hiperlocal envejece rápido, así que en el servidor las alertas caducan por categoría. Un trabajo diario de `pg_cron` (`supabase/retention.sql`, ya activo en el proyecto) las borra a medianoche de Buenos Aires: seguridad y tránsito **2 días**, promos **3**, cultura y eventos **7**, y el resto **3**. Al borrarse una alerta, un trigger llama a una Edge Function (`supabase/functions/delete-alert-image`) que borra también su foto del almacenamiento. La app deja de mostrar las caducadas al instante y en modo local las borra al abrirse.

## Hoja de ruta

- [ ] Elegir qué categorías avisan
- [x] Valoración del informante calculada en el servidor (vista `author_reputation`)
- [ ] Registro de usuario y perfiles con métricas de contribución
- [ ] Modo sin conexión: mosaicos del mapa en caché y alertas guardadas
- [ ] Compartir ubicación y botón de emergencia
- [ ] Versión para iPhone (not Available yet)

## Privacidad y cuenta

- [Política de privacidad](https://hans-rafael.github.io/Informador/privacidad.html)
- [Eliminar mi cuenta](https://hans-rafael.github.io/Informador/eliminar-cuenta.html) (también se puede desde la app: *Perfil → Eliminar cuenta*)
- Contacto: apk.infobarrio@yahoo.com

## Autor

**Hans García** · [LinkedIn](https://linkedin.com/in/hans-garcia-developer) · [GitHub](https://github.com/Hans-Rafael)
