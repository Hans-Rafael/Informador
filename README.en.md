[🇪🇸 Español](README.md) · **🇬🇧 English**

# InfoBarrio

> **Your city, your news.** The news around you: contribute or receive it.

InfoBarrio (working name: *Informador*) is a mobile app to find out what is happening **around the corner** and tell your neighbors about it: street closures, loose dogs, fairs, neighborhood deals, utility outages. Alerts show up on a map, neighbors can **verify** them, and anyone can **report** them if they are false or inappropriate.

The project comes from a complete UX study (research, benchmarking, proto-personas, card sorting, wireframes) and this app is its MVP.

| Home | Alerts | Share | My places | News |
| --- | --- | --- | --- | --- |
| <img src="docs/screenshots/inicio.png" alt="Home" width="160"> | <img src="docs/screenshots/alertas.png" alt="Alerts" width="160"> | <img src="docs/screenshots/compartir.png" alt="Share" width="160"> | <img src="docs/screenshots/mis-sitios.png" alt="My places" width="160"> | <img src="docs/screenshots/noticias.png" alt="News" width="160"> |

*The screenshots show the app in Spanish; it also runs in English, Portuguese and Hindi.*

## Download the test app (Android)

You can try InfoBarrio without building anything by installing the test APK:

**[⬇️ Download InfoBarrio.apk](https://github.com/Hans-Rafael/Informador/releases/latest)** (Android 7.0 or later, about 103 MB; includes Spanish, English, Portuguese and Hindi)

1. Open the link on your phone and download `InfoBarrio.apk` from the *Assets* section.
2. Open the downloaded file. If Android asks, allow installation from that source (browser or file manager).
3. Tap **Install** and open the app.

> [!NOTE]
> **About Android's security warning.** This is a test (*beta*) version distributed outside Google Play. Because of that, Android will show a message such as *"This type of file can harm your device"* or *"Google Play Protect doesn't recognize this app"*. It is a standard system warning for any app that does not come from an official store; **it does not mean the app is malicious**.
>
> For extra safety, download the APK only from this repository and not from third-party links. The source code is public and you can review it or build the APK yourself (see [Build the APK](#build-the-apk)). Once you have tried it, you can turn off installation from unknown sources again in your phone settings.

## What's included

| MVP feature | Status |
| --- | --- |
| Map with the user's location | ✅ |
| Alerts on the map, with a color and icon per category | ✅ |
| News editor (category, text, photo and location) | ✅ |
| Category selection | ✅ |
| Filters by category, date, proximity, verified and sort order | ✅ |
| News verification by neighbors | ✅ |
| Moderation and content reporting, with different rules per report type | ✅ |
| My places (home, work and places of interest) | ✅ |
| Local news from your city (Google News and Bing News) | ✅ |
| Alerts shared between users (Supabase, real time) | ✅ |
| Welcome screen and offline notice on the map | ✅ |
| Push notifications by radius | ✅ (requires Firebase, see `supabase/README.md`) |
| Reporter reputation by unique alias («trusted» and «leader» levels based on verifications from registered accounts) | ✅ |
| Email account (code, no password), profile with alias and photo, and account deletion | ✅ |
| Languages: Spanish, English, Portuguese and Hindi (the Hindi is a draft awaiting native review) | ✅ |

With no setup, the app runs in **local mode**: data is stored only on the phone and there are sample alerts. Once the Supabase keys are set, it switches to **server mode** on its own.

## Screens

They follow the site map from the UX study.

| Screen | File | What it does |
| --- | --- | --- |
| Home | `src/app/(tabs)/index.tsx` | Full-screen map and a draggable bottom sheet "In this area" with an adjustable radius |
| Alerts | `src/app/(tabs)/alertas.tsx` | Alert list, category chips and the **Filters** sheet |
| Share | `src/app/compartir.tsx` | News editor (opened from the center tab) |
| My places | `src/app/(tabs)/mis-sitios.tsx` | Home, work and places of interest with their nearby alerts |
| News | `src/app/(tabs)/noticias.tsx` | Local headlines from your city, taken from Google News and Bing News; they open on the publisher's site |
| Detail | `src/app/alerta/[id].tsx` | Verify, report, share and see the reporter |
| My account | `src/app/cuenta.tsx` | Create the account or sign in with a code sent by email |
| Profile | `src/app/perfil.tsx` | Alias, photo, your alerts and places, sign out, delete the account and buy a coffee |
| Welcome | `src/components/welcome.tsx` | First use: explains the app and asks for location |

## Technologies

- [React Native](https://reactnative.dev/) 0.86 with [Expo](https://expo.dev/) SDK 57 and [Expo Router](https://docs.expo.dev/router/introduction/)
- TypeScript
- [React Native Paper](https://callstack.github.io/react-native-paper/) (Material Design 3)
- Map: [Leaflet](https://leafletjs.com/) + OpenStreetMap inside a `WebView`: free and no API key
- [Supabase](https://supabase.com/): Postgres database, anonymous session that turns into an email account, photo storage and real time
- pnpm as the package manager

## Structure

```
src/
  app/            Screens and routes (Expo Router)
  components/     Cards, map, bottom sheet, chips, welcome…
  lib/
    store.tsx       Global state, location and local persistence
    remote.ts       Supabase access (alerts, votes, photos)
    supabase.ts     Supabase client (null if the keys are missing)
    connectivity.ts Connection check for the map
    push.ts         Notification permission and token
    categories.ts   Categories, radii and thresholds
    theme.ts        Light and dark Material 3 theme
supabase/
  schema.sql      Tables, row-level security (RLS) and images
  push.sql        Tokens and radius notification trigger
  retention.sql   Alert expiry by category (pg_cron)
  README.md       Supabase setup
```

## Getting started

### Requirements

- Node.js 20 or later (tested with 22) and [pnpm](https://pnpm.io/) (`corepack enable`)
- To build on your PC: JDK 17 or later (tested with 21) and the Android SDK
  (platform 36, build-tools 36.0.0 and NDK 27.1.12297006), with `ANDROID_HOME` set
- An Android phone with **USB debugging** turned on, or an emulator

### Install and run

```bash
pnpm install

# 1. Build and install the development app on the connected phone (the first time takes a few minutes)
pnpm android

# 2. Start the JavaScript server. Changes show up when you save (or with `r`)
adb reverse tcp:8081 tcp:8081
pnpm start --dev-client
```

The project uses `expo-dev-client`, so it needs this *development build*: Expo Go is not enough. As long as you only change code in `src/`, there is no need to rebuild. If you add or change native dependencies, run `pnpm android` again.

If Metro does not see a new file, restart it clearing the cache: `pnpm start --dev-client -c`.

### Connect Supabase (shared data)

1. Create a free project at [supabase.com](https://supabase.com), turn on **Anonymous Sign-Ins** and run `supabase/schema.sql` in the SQL Editor. The detailed steps are in [`supabase/README.md`](supabase/README.md).
2. Create a `.env` file in the root (it is not committed to git):

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-public-key
   ```

3. Restart Metro with `pnpm start --dev-client -c`: Expo reads the `.env` on startup.

The `anon`/*publishable* key is public by design and can ship inside the app: the real protection is the RLS rules in `schema.sql`. **Never** put the `service_role` key in the app or in the repository.

### Push notifications by radius

When someone posts an alert, phones that have it within their radius (except the author) get a notice, and tapping it opens the alert. They are turned on in the welcome screen or with the **Notify me about nearby alerts** switch in *Alerts → Filters*. Only an approximate area (~100 m) is stored, never the exact position.

Requirements (all free):

1. **Supabase:** run `supabase/push.sql` in the SQL Editor (token table and sending trigger).
2. **Firebase:** create a project, register the Android app `com.hansgarcia.infobarrio` and put `google-services.json` in the project root (it is not committed to git).
3. **EAS:** upload the Firebase service account key with `pnpm exec eas credentials -p android` (FCM V1). **It is a secret: do not commit it to git.**
4. **Rebuild** the app once (`pnpm android`), because `expo-notifications` is a native library.

The detailed steps and how to test are at the end of [`supabase/README.md`](supabase/README.md). Without `google-services.json` the app still builds, just without push; and you need a real phone, emulators do not receive notifications.

## Build the APK

**On your PC** (the fastest option; it uses your `.env` and leaves the app installed on the phone):

```bash
pnpm android --variant release
# APK: android/app/build/outputs/apk/release/app-release.apk
```

**In the cloud with EAS Build** (to share a download link):

```bash
pnpm exec eas login
# Once: give EAS the public keys (the local .env does not reach the cloud)
pnpm exec eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value https://YOUR-PROJECT.supabase.co --visibility plaintext
pnpm exec eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value your-public-key --visibility plaintext

pnpm apk    # eas build -p android --profile preview
```

For push notifications, EAS also needs `google-services.json`, which is not in git. Give it as a file variable (once):

```bash
pnpm exec eas env:create --environment preview --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive
```

EAS builds with what is in your local folder. On the free plan, the queue can take more than an hour. If an `eas env:create` flag is missing, see `pnpm exec eas env:create --help`.

The final build on your PC carries the JavaScript **inside** the APK: it does not update on its own. Every time you change code you have to build it again. The APK signed with the test key is for testers, not for uploading to Google Play.

## Design decisions

The UX study (in `Diseño UX-Informador`) guides the interface:

- **Home** with the map on top and the "In this area" sheet below, as in the wireframes.
- **Bottom bar with 5 items**: Home, Alerts, Share (center), My places and News.
- **Filters inside Alerts**, as the card sorting recommended.
- **Alert color by category** (red for safety, orange for traffic…), as the user journey proposed.
- **The name InfoBarrio**, chosen by users in the naming survey.

## Moderation

Every report has a type, and the type decides how much it weighs:

| Report type | Hidden when… |
| --- | --- |
| Offensive content | there are **2** reports, even if it has verifications |
| False information and spam | they add up to **3 or more** reports **and** more reports than verifications |
| Wrong location | never: the news may be true, it is only counted |

This way news confirmed by several neighbors does not fall because of a few reports, and a user cannot report more than 20 times a day. The alert is hidden, not deleted: it stays for review through the `alerts_reported` view in the Supabase dashboard, and expiry removes it later.

## Alert expiry

Hyperlocal news ages fast, so on the server alerts expire by category. A daily `pg_cron` job (`supabase/retention.sql`, already active in the project) deletes them at midnight Buenos Aires time: safety and traffic **2 days**, deals **3**, culture and events **7**, and the rest **3**. When an alert is deleted, a trigger calls an Edge Function (`supabase/functions/delete-alert-image`) that also removes its photo from storage. The app stops showing expired alerts right away, and in local mode it deletes them when it opens.

## Roadmap

- [ ] Choose which categories notify
- [x] Reporter rating computed on the server (`author_reputation` view)
- [ ] User sign-up and profiles with contribution metrics
- [ ] Offline mode: cached map tiles and saved alerts
- [ ] Share location and emergency button
- [ ] iPhone version (not available yet)

## Privacy and account

- [Privacy policy](https://hans-rafael.dev/Informador/privacidad.html)
- [Delete my account](https://hans-rafael.dev/Informador/eliminar-cuenta.html) (also available in the app: *Profile → Delete account*)
- Contact: apk.infobarrio@yahoo.com

## Author

**Hans García** · [LinkedIn](https://linkedin.com/in/hans-garcia-developer) · [GitHub](https://github.com/Hans-Rafael)
