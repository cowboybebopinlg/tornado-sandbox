# 🗺️ Tornado Alley 3D Sandbox — Next Steps & Product Roadmap

This roadmap outlines high-impact educational, gameplay, and technical enhancements for upcoming iterations.

---

## Phase 1: Storm Chaser Gameplay & Mission Objectives (Kid Engagement)
1. **Deployable Weather Probes ("Turtle" Pods / Dorothy Mode)** — ✅ *Implemented (`WeatherProbeSystem.ts`)*:
   - Drive ahead of the tornado's path, park on the highway, and tap **`📡 Drop Probe`** to deploy an armored sensor pod on the road.
   - When the tornado core sweeps over the probe, unlock the **"Inside the Vortex Telemetry Badge"** showing peak core wind speed, lowest barometric pressure (`mb`), and updraft velocity!
2. **Procedural Web Audio & Doppler Siren Soundscape** — ✅ *Implemented (`StormAudioService.ts`)*:
   - Zero-asset Web Audio API synthesis (with 1-tap Mute/Unmute FAB):
     - Pickup truck V8 engine rumble (pitch-modulated by `telemetry.chaser.engineRpm`), dirt gravel crunch when off-road, and wind roar scaling with proximity.
     - Distant town warning sirens, thunderclaps synced to `lightningLight`, transformer power-flash arcs, and probe intercept chimes.
3. **Photo & Radar Snapshot Scrapbook** — ✅ *Implemented (`SceneManager.captureWindshieldPhoto` + `ScrapbookModal.tsx`)*:
   - Tap **`📸 Snap`** in Storm Chaser Mode to capture a telemetry-stamped screenshot (storm name, EF rating, wind MPH, GPS, range) saved locally in the Scrapbook gallery.

---

## Phase 2: Enhanced 3D Tornado Visuals & Multi-Vortex Physics
1. **Visible Sub-Vortices & Horizontal Vortices** — ✅ *Implemented (`VortexSystem.ts`)*:
   - Multi-vortex giants (*El Reno 2013*, *Joplin 2011*, *Tuscaloosa 2011*, *Jarrell 1997*, *Xenia 1974*, and EF4+ wedges) orbit 3–4 secondary suction funnels around the main condensation wall.
2. **Dynamic Funnel Morphing Along the Track (`Rope → Cone → Wedge → Rope-Out`)** — ✅ *Implemented (`VortexSystem.ts`)*:
   - Dynamically morphs the GLSL vertex shader taper curve (`uWedgeFactor`) from `widthYardsAtPoint` so the funnel starts as a skinny twisting rope, widens into a flat-bottomed wedge at peak intensity, and narrows into a rope during dissipation.
3. **Power Flash (Blue-Green Transformer Arcs) at Night** — ✅ *Implemented (`PropPhysicsSystem.ts` + `SceneManager.ts`)*:
   - Triggers bright cyan-green electrical transformer ground flashes (`THREE.PointLight` + glowing arc burst + audio zap) whenever houses, barns, or water towers are lifted.

---

## Phase 3: Expanded Historical & Educational Features
1. **Interactive U.S. Map Selector View** — ✅ *Implemented (`UsStormMapSelector.tsx`)*:
   - Toggleable **`🗺️ U.S. Map`** view inside `StormSelectorModal.tsx` showing geographic EF-color-coded pins for all 15 historical storms across Tornado Alley and Dixie Alley.
2. **"Build-Your-Own Historical Outbreak" Custom Track Drawer** — ✅ *Implemented (`CustomOutbreakBuilder.tsx`)*:
   - Toggleable **`✏️ Build Storm`** mode allowing players to tap waypoints on an OpenStreetMap pad, set EF ratings and peak cone widths, and launch straight into 3D Replay or Storm Chaser Mode.
3. **Progressive Web App (PWA) Offline Support** — ✅ *Implemented (`public/manifest.webmanifest` + `public/sw.js`)*:
   - Added web app manifest and lightweight service worker registration so the app can be installed to an iPad, Android tablet, or phone home screen.

---

## Phase 4: Immersive First-Person, Realistic Assets & Volumetric Atmosphere *(Ready Locally)*
1. **Dedicated First-Person Gyro & DSLR Viewfinder Mode** — ✅ *Implemented (`GyroOrientationService.ts`, `ControlDrawer.tsx`, `StormChaserSystem.ts`)*:
   - Completely separate from **Drive Truck** (no truck spawned, minimal HUD with rule-of-thirds grid, focus reticle, compact range/wind pill, and **`SHUTTER`** button).
   - Supports mobile `DeviceOrientationEvent` gyroscope look (with iOS 13+ permission prompt + `Zero` recalibration) and touch/mouse drag fallback.
2. **GLSL Supercell Skybox Dome** — ✅ *Implemented (`StormSkySystem.ts`)*:
   - 360° atmospheric sky dome with Tornado Alley hail-core green/slate gradients, drifting FBM storm clouds, clear-slot sunset horizon glow, and internal sheet-lightning illumination.
3. **Volumetric Dual-Layer Funnel & Mesocyclone Wall Cloud** — ✅ *Implemented (`VortexSystem.ts`)*:
   - Inner dense condensation column with Fresnel silhouette softening + swirling outer vapor sheath, 3-tier rotating mesocyclone wall cloud, and multi-tone ground debris skirt.
4. **Textured CC0 Kenney 3D Models & Realistic Destruction** — ✅ *Implemented (`PropPhysicsSystem.ts`, `StormChaserSystem.ts`, `public/models/`)*:
   - Multi-variant textured buildings (`building_a`–`d.glb`), garages (`building_garage.glb`), trees (`tree.glb`), and red exterior pickup (`vehicle_truck_red.glb`) normalized to life-size scale.
   - Buildings collapse into grounded foundation rubble and trees topple sideways while **160 instanced wood/roofing/branch debris planks** swirl upward into the funnel.
5. **Hybrid Sampled + Procedural Soundscape & Calibrated Pacing** — ✅ *Implemented (`StormAudioService.ts`, `SceneManager.ts`, `public/audio/`)*:
   - Layered real CC0 `.ogg` samples (`engine.ogg`, `skid.ogg`, `impact.ogg`) with 46 Hz sub-bass freight-train rumble, howling gusts, multi-crack rolling thunder, and DSLR shutter click.
   - Slowed default replay pacing (`0.014/sec` overhead, `0.0038/sec` ground) for realistic storm observation.

---

## Phase 5: Next-Level Immersion & Realism *(In Progress Locally)*
1. **Spatial 3D Stereo Audio (`StereoPannerNode`)** — ✅ *Implemented (`StormAudioService.ts`, `SceneManager.ts`)*:
   - Pans the tornado's freight-train roar, howling gusts, sub-rumble, and sirens dynamically left/right as you turn your head with the **First-Person Gyro** or drive past the storm.
2. **3D Forked Cloud-to-Ground Lightning Bolts** — ✅ *Implemented (`LightningBoltSystem.ts`, `SceneManager.ts`)*:
   - Renders jagged, branching 3D lightning bolts connecting the supercell wall cloud to the terrain whenever lightning strikes.
3. **First-Person Walking, Tap-on-Map Placement & Telephoto Optical Zoom (`1x / 3x / 6x`)** — ✅ *Implemented (`StormChaserSystem.ts`, `SceneManager.ts`, `ControlDrawer.tsx`)*:
   - Tap anywhere on the 3D map to drop into First-Person Mode (plus **`📍 Relocate`** anytime), walk on foot (`WASD` / arrow buttons), stay 100% unaffected by vortex lift/tremor, and switch between `1x`, `3x`, and `6x` telephoto lenses in the DSLR Viewfinder.
4. **Proximity Camera Tremor (Drive Truck Mode)** — ✅ *Implemented (`StormChaserSystem.ts`)*:
   - Adds subtle low-frequency camera shake when driving the pickup truck within `0.45 miles` of an `EF2+` vortex.
5. **3D Rear-Flank Downdraft Hail Core** — ✅ *Implemented (`VortexSystem.ts`)*:
   - Falling translucent hailstones in the rear-flank downdraft on `EF2+` storms.
6. **"NWS Post-Storm Damage Survey" Mode** — ✅ *Implemented (`PropPhysicsSystem.ts`, `SceneManager.ts`, `ControlDrawer.tsx`)*:
   - Tap collapsed rubble or snapped trees in 3D Map Mode to inspect an authentic Enhanced Fujita (EF) Damage Indicator report.

---

## Phase 6: Additional High-Impact Enhancements *(Completed)*
1. **Truck Headlights, Roof Lightbar & Windshield Raindrops** — ✅ *Implemented (`StormChaserSystem.ts`, `ControlDrawer.tsx`)*:
   - `SpotLight` headlight beam + alternating amber/blue roof strobe lightbar on the pickup truck, plus windshield rain streaks inside the precipitation core.
2. **Metallic Hail-on-Hood Audio & RFD Gust Front** — ✅ *Implemented (`StormAudioService.ts`, `VortexSystem.ts`)*:
   - Metallic hailstone pings when driving near an `EF2+` hail shaft, plus a curved RFD gust-front shelf cloud sweeping ahead of the supercell.
3. **Interactive Doppler Velocity ("Gate-to-Gate Shear") Overlay** — ✅ *Implemented (`WeatherOverlaySystem.ts`)*:
   - Red/green **NEXRAD Storm-Relative Velocity** rotation couplet mode selectable alongside reflectivity.
4. **Storm Chaser "Mission Log" & Achievement Badges** — ✅ *Implemented (`MissionLogModal.tsx`, `App.tsx`, `TopTelemetryHud.tsx`)*:
   - Tracks 12 kid-friendly milestones in `localStorage` (*Dorothy Probe Intercept*, *Inside the Vortex*, *Storm Photographer*, *Tornado Alley Explorer*, *Outbreak Architect*, *NWS Field Surveyor*, *EF5 Core Survivor*, *Off-Road Wrangler*, *Doppler Meteorologist*, *Storm Historian*, *Paparazzi Pro*, *Nocturnal Chaser*).
5. **Code-Splitting & Bundle Size Optimization** — ✅ *Implemented (`App.tsx`)*:
   - Lazy-loaded `StormSelectorModal`, `ScrapbookModal`, and `MissionLogModal` with `React.lazy()` + `<Suspense>`.
6. **UI/UX Simplification & Mobile Ergonomics Pass** — ✅ *Implemented (`TopTelemetryHud.tsx`, `ControlDrawer.tsx`)*:
   - Cut Overhead Map right-edge FABs from 7 → 4 (`Center`, `Map Style`, `Audio`, `Reset`), consolidated `Photos` & `Missions` into compact top-right pills, removed redundant bottom-dock `Storms` button (5 clean dock tabs), and stripped Drive Truck down to a slim translucent top bar + compact driving controller.

---

## Phase 7: Google Play Store Transition, Mobile UX & Free/Paid Architecture *(In Progress)*
1. **Streamlined Storm Start Flow & Further UI/UX Cleanup** — ✅ *Implemented (`StormSelectorModal.tsx`)*:
   - Added 1-tap **`Watch 3D`**, **`🚗 Drive`**, and **`📷 1st-Per`** launch buttons directly on the centered Turnstile storm card, keeping the full Dossier & Custom Setup one tap below.
2. **Dual-Thumbstick Mobile Truck Controls** — ✅ *Implemented (`VirtualThumbstick.tsx`, `ControlDrawer.tsx`)*:
   - Replaced discrete tap buttons with multi-touch proportional **Dual Virtual Thumbsticks** (Left stick = analog steering `[-1, +1]`; Right stick = smooth throttle/brake/reverse `[-1, +1]`).
3. **Free vs. Paid App Architecture (`EntitlementService` — Option A: Single App + One-Time IAP)** — 🟡 *Scaffolding Ready (`EntitlementService.ts`, `ProUnlockModal.tsx`)*:
   - **Chosen Model**: Single free Google Play app with a one-time non-consumable **Google Play Billing** unlock (*"Unlock Full Storm Archive"* — zero ads, zero subscriptions) behind a kid-safe **Parental Gate** for Families Policy compliance.
   - Free tier includes 5 signature storms + Overhead 3D Replay + Drive Truck; Pro IAP unlocks all 15 historical storms, Build-Your-Own Outbreak, First-Person Gyro Mode, and Deployable Weather Probes.
4. **Capacitor Android Wrapper & Native Polish**:
   - Wrap the `dist/` Vite build via `@capacitor/android` targeting API 35+, handle Android hardware Back button & background audio/render pause, add safe-area insets + keep-awake, and integrate native Share/Gallery export for Scrapbook photos.
5. **Play Store Assets, Offline Hardening & Compliance**:
   - Generate PNG & adaptive Android icons (`192×192`, `512×512`), `1024×500` feature graphic, and phone/tablet screenshots.
   - Add an "About & Attribution" screen (NOAA, OSM, Esri, AWS, Kenney CC0) — ✅ *Implemented (`CreditsModal.tsx`)*, host a public Privacy Policy URL, complete Play Console Data Safety & IARC rating, and configure release `.aab` signing + Closed Testing track.
6. **Cross-Platform Achievements (`Google Play Games` & `Apple Game Center`)** — ✅ *Hooks Ready (`PlatformAchievementsService.ts`)*:
   - Maps all 12 Mission Log badges to `gpgs_*` (Google Play Games) and `gc_*` (future Apple Game Center) achievement IDs via a unified native bridge.
7. **NWS Doppler Design System, Chaser UX & Engine Lifecycle** — ✅ *Implemented (`primitives.tsx`, `index.css`, `StormChaserSystem.ts`, `RoadNetworkSystem.ts`, `App.tsx`)*:
   - Replaced generic card/button styling with the **NWS Doppler / Tactical Storm Command** design system (`PrimaryButton`, `SecondaryButton`, `TertiaryButton`, `ConsoleHeader`, `ConsoleDrawer`, `ConsoleFooter`).
   - Fixed dash-view interior washout (`cabLight` scaling + matte interior roughness), pulled back and raised the default 3rd-person chase camera, added separate `BRK` / `GAS` pedals, and reduced storm/vehicle speed timings by 50%.
   - Anchored 3D road shoulders to terrain with sloped embankment skirts (`RoadNetworkSystem.ts`).
   - Unloaded `SceneManager` WebGL resources and suspended `StormAudioService` whenever leaving the 3D map screen.

---

## Phase 8: High-Priority Engineering & Gameplay Improvements *(Completed)*
1. **Bundle Code-Splitting & Lint Cleanup** — ✅ *Implemented (`App.tsx`)*:
   - Dynamic-imported `SceneManager` so Three.js & engine systems only load when launching the 3D map, and resolved `App.tsx` React hook warnings (`oxlint`: 0 warnings, 0 errors).
2. **Persistent Settings & Launch Defaults** — ✅ *Implemented (`App.tsx`, `StormSelectorModal.tsx`)*:
   - Persists `AppSettingsModal` preferences (`weather`, `terrain`, `isMuted`) in `localStorage` (`tornado_settings_v1`) and seeds `StormSelectorModal` defaults from them.
3. **Storm Chaser Bearing Compass** — ✅ *Implemented (`StormChaserSystem.ts`, `ControlDrawer.tsx`)*:
   - Live relative tornado bearing arrow (`bearingToTornadoDeg`) and distance badge in the Storm Chaser HUD.
4. **End-of-Track Storm Summary & RFD Crosswind Buffeting** — ✅ *Implemented (`StormSummaryModal.tsx`, `SceneManager.ts`, `StormChaserSystem.ts`)*:
   - Displays a post-track damage/probe telemetry summary card when a historical tornado completes, and adds RFD gust-front crosswind pull while driving near `EF2+` cores.
5. **IAP Gate Wiring & Automated Unit Tests** — ✅ *Implemented (`StormSelectorModal.tsx`, `App.tsx`, `tests/core.test.mjs`)*:
   - Wired `EntitlementService` + `ProUnlockModal` to Pro storms/modes (`VITE_ENABLE_PAYWALL=true`), and added Node unit tests for `GeoProjection` and `HISTORICAL_TORNADOES`.
