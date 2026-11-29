# Google Play Store Launch Checklist

This checklist tracks the remaining native Android, asset, and Play Console steps to take **Tornado Alley 3D Sandbox** from its hardened web build to production on Google Play.

## 1. Capacitor Android Wrapper (API 35+)
- [ ] Install Capacitor & plugins in `tornado-sandbox/`:
  ```bash
  npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/app
  npm install @capgo/capacitor-native-purchases
  npx cap init "Tornado Alley 3D" "com.tornadoalley.sandbox" --web-dir=dist
  npx cap add android
  ```
- [ ] Set `compileSdkVersion = 35` and `targetSdkVersion = 35` in `android/variables.gradle`.
- [ ] Build with paywall enabled for Play Store:
  ```bash
  VITE_ENABLE_PAYWALL=true npm run build && npx cap sync android
  ```
- [ ] Test on a physical Android device via USB (`adb`) — verify:
  - Hardware Back button closes modals / returns to Storm Selector.
  - Backgrounding the app pauses WebGL rendering and suspends `StormAudioService`.
  - `Low / Med / High` 3D Render Quality toggle in App Settings works smoothly on mid-tier hardware.

## 2. Store & Branding Assets
- [ ] Generate PNG app icons (`192×192`, `512×512`) and Android adaptive foreground/background layers, and update `public/manifest.webmanifest`.
- [ ] Create `1024×500` Google Play Feature Graphic.
- [ ] Capture phone + 7"/10" tablet screenshots (Storm Selector, Overhead 3D NEXRAD, Drive Truck, First-Person DSLR Viewfinder, NWS Damage Survey).

## 3. Google Play Billing & Play Games
- [ ] Create one-time non-consumable IAP product `pro_storm_archive` in Play Console (**Monetize → Products → In-app products**).
- [ ] Create the 12 `gpgs_*` achievements in Play Console (**Play Games Services → Achievements**) matching `src/services/PlatformAchievementsService.ts`.
- [ ] Verify purchase + **Restore Previous Purchase** using a Play Console License Tester account.

## 4. Policy, Data Safety & Closed Testing
- [ ] Host `PRIVACY_POLICY.md` at a public HTTPS URL (e.g., GitHub Pages `/privacy.html`) and add it to Play Console **App Content → Privacy Policy**.
- [ ] Complete **Data Safety** (no personal data collected/shared; optional Play Billing / Play Games).
- [ ] Complete **IARC Content Rating** & **Target Audience / Families** declarations (confirm randomized Parental Gate + zero ads).
- [ ] Generate signed release `.aab` (`./gradlew bundleRelease`) and run the required **Closed Testing** track (12 testers for 14 continuous days for personal accounts) before applying for Production.
