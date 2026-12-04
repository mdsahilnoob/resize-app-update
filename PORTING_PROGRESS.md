# Porting Progress

Source: `../resize-app` (original Flutter app — unchanged)
Target: `resize-app-update` (Expo + React Native + TypeScript)

## Stage 1 — complete

- [x] Scaffold Expo SDK 58 / React Native 0.88 / TypeScript.
- [x] Expo Router navigation.
- [x] Home with Compress / Resize / Convert / Batch cards and Recent.
- [x] Compress editor with quality, longest-side presets, target KB/MB (best effort).
- [x] Resize editor with pixels/percent, aspect lock, quick sizes, stretch/crop.
- [x] Convert editor for JPEG / PNG / WebP.
- [x] Batch selection, sequential processing, 3/day free limit, save all/share.
- [x] Incoming share target on Android via `expo-sharing` config + native-intent redirect (SEND / SEND_MULTIPLE).
- [x] Save to Photos, Android SAF save-as, share sheet.
- [x] Recent history and settings persisted with AsyncStorage/Zustand.
- [x] Onboarding, Pro placeholder, local privacy template.
- [x] Generated original icon/splash artwork (no copied assets).
- [x] Android hardening: backup off, cleartext off, broad media/system-alert permissions blocked.
- [x] Config plugin for generated native manifest (`plugins/withAndroidHardening.js`).
- [x] Typecheck, ESLint, Expo Doctor, Android/iOS JS bundle export all pass.
- [x] Mobile-only project: web platform, web script, web config, and web-only dependencies removed.

### Verification

```text
npx tsc --noEmit                 PASS
npx expo lint                    PASS
npx expo-doctor                  20/20 checks passed
npx expo export --platform android  PASS
npx expo export --platform ios      PASS
```

Device/native runtime testing is still required on your machine (Android SDK/Java are not available in this environment).

## Stage 2 — next

- [ ] Local Expo Module `modules/image-engine` (Kotlin) for:
  - BMP output.
  - TIFF input/output.
  - DPI read/write.
  - EXIF metadata copy/retention.
  - Exact target-size search with quality + downscale.
  - Memory budgeting / `inSampleSize`.
- [ ] Route `processImage()` to the native module when available; keep `expo-image-manipulator` fallback.
- [ ] Add native module unit/golden tests.
- [ ] Add foreground service for long batch jobs.
- [ ] Add cache janitor/TTL.
- [ ] Add AdMob/UMP with your own IDs and consent.
- [ ] Add RevenueCat/Play Billing with server-verified entitlement.
- [ ] Add localization and accessibility audit.
- [ ] Add E2E tests (Maestro/Detox) and release build.

## Deliberate exclusions

The following were **not copied** from the original project:

- Copyrighted artwork, icons, onboarding photos, and branding.
- AdMob app/unit IDs.
- Play Billing product IDs.
- PairIP configuration/signing material.
- Any API keys, tokens, or secrets.
- Original Dart/Kotlin source.

These must be replaced with your own authorized assets and credentials.
