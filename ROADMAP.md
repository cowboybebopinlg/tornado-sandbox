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
