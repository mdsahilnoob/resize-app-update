# Resize Lab — Expo + React Native port

This project is the **Expo + React Native + TypeScript** port of the audited Flutter app. The original decompiled project in `../resize-app` is untouched.

> **What is not included:** the original app’s copyrighted artwork/branding, AdMob IDs, product IDs, signing material, PairIP configuration, API keys, or secrets. All such values are placeholders. Use your own assets and credentials.

## Status: Stage 1 — functional JS image pipeline

**Mobile-only:** `platforms` is set to `android` and `ios`; the web target, web script, web config, and web-only dependencies have been removed.

Implemented and verified with `tsc`, ESLint, Expo Doctor, and Android/iOS JS bundle export:

- Expo SDK 58 / React Native 0.88 / TypeScript.
- Expo Router with Home, Recent, Settings, Editor, Batch, Share-in, Onboarding, Pro, and Privacy routes.
- JPEG / PNG / WebP processing via `expo-image-manipulator`.
- Compress with longest-side presets, quality controls, and **best-effort target KB/MB**.
- Resize by pixels or percent, aspect-ratio lock, quick sizes, stretch or center-crop.
- Convert between JPEG, PNG, and WebP.
- Batch selection, sequential processing, free 3-runs/day limit, save all/share per item.
- Incoming image shares on Android via `expo-sharing` + Expo Router native-intent handling (requires a development/EAS build).
- Save to Photos, Android “Save as…” via SAF, and share sheet.
- Local Recent list and settings via AsyncStorage/Zustand.
- Privacy screen, local-only processing, metadata stripped (JS pipeline).
- Generated app icon/splash artwork (original, not copied).
- Android hardening: `allowBackup=false`, `usesCleartextTraffic=false`, blocked broad media permissions, blocked `SYSTEM_ALERT_WINDOW`, camera/mic removed.

## Not yet ported / intentionally pending

| Item | Reason / next step |
|---|---|
| Incoming share | Android sharesheet `SEND` / `SEND_MULTIPLE` via `expo-sharing`; requires a development/EAS build. | `VIEW`/`EDIT` open-with filters are not yet wired; share sheet is the supported path. |
| BMP and TIFF output | Needs a native Kotlin Expo Module; JS pipeline cannot encode them. |
| DPI read/write | Native Expo Module. |
| Metadata retention (EXIF/GPS) | Native Expo Module with AndroidX ExifInterface. |
| Exact target-size guarantee | JS pipeline is best-effort; native quality/downscale search is needed for parity. |
| AdMob/UMP | No original IDs/keys included; integrate your own AdMob app/unit IDs and consent. |
| Play Billing/RevenueCat | No original product IDs/keys included; add server-verified entitlement. |
| PairIP/licensing | Original protection not copied. |
| Foreground-service batch | Current batch is sequential and should remain in foreground. |
| Full localization | Original translation payloads were not in the audit artifact. |

The original audit identified the native engine contract. The next phase is to add `modules/image-engine` as a local Expo Module and route `processImage()` to it when available, falling back to `expo-image-manipulator` in Expo Go.

## Run

```sh
npm install
npx expo start          # JS-only development; native share intent/ads/IAP need a dev build
npx expo run:android    # local development build (requires Android SDK/Java)
npx expo-doctor
npx tsc --noEmit
npx expo lint
```

For EAS:

```sh
npx eas-cli@latest build --profile development --platform android
```

Expo Go supports the basic editor/batch UI, but **incoming share intents and any future native module/ads/billing require a development build**, not Expo Go.

## Project layout

```
src/app/                 Expo Router routes
  (tabs)/                Home, Recent, Settings
  editor.tsx             Compress / Resize / Convert editor
  batch.tsx              Batch flow
  share.tsx              Incoming-share action sheet
  onboarding.tsx
  pro.tsx
  privacy.tsx
src/components/          UI primitives
src/services/            Image picker/process/save/share pipeline
src/stores/              Zustand editor and settings stores
src/theme/               Brand tokens and Paper theme
plugins/                 Config plugins (Android hardening)
```

## Security notes

- No app secrets or original keys are in this repository.
- `android:allowBackup="false"` and `android:usesCleartextTraffic="false"` are enforced through `plugins/withAndroidHardening.js`.
- Broad `READ_MEDIA_*` and `SYSTEM_ALERT_WINDOW` permissions are blocked.
- The app uses the system photo picker and SAF where available.
- Processed files are stored in the app’s private document/cache directories; the Recent list can be cleared in Settings.
- A production release still needs its own privacy policy, Play Data Safety declaration, consent flow, and server-side purchase verification.

## Package identity placeholders

`app.json` uses:

- Android package: `com.example.resizelab`
- iOS bundle: `com.example.resizelab`
- Scheme: `resizelab`

Replace these and the placeholder icon/branding before publishing.

## Known tooling advisory

`npm audit` reports 3 moderate `minimatch` advisories pulled through Expo's build tooling. `npm audit fix --force` would downgrade Expo to SDK 52, which is a breaking change, so it was not applied. Re-check when Expo ships a patched dependency; this is build-time tooling, not app runtime code.

