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

## Phase 5: Next-Level Immersion & Realism *(Proposed Next Steps)*
1. **Spatial 3D Stereo Audio (`PannerNode` / Stereo Panning)**:
   - Pan the tornado's freight-train roar, howling gusts, sirens, and debris crashes dynamically left/right as you turn your head with the **First-Person Gyro** or drive past the storm!
2. **3D Forked Cloud-to-Ground Lightning Bolts**:
   - Render visible jagged 3D lightning bolts connecting the supercell wall cloud to the terrain, silhouetting the funnel and briefly lighting up the landscape.
3. **First-Person Walking + Telephoto Optical Zoom (`1x / 3x / 6x`)**:
   - Add subtle on-foot movement (`WASD` / compact touch pad) and a telephoto zoom toggle in the First-Person DSLR Viewfinder so you can frame close-up shots of swirling sub-vortices.
4. **Windshield Raindrops, Mud Splatter & Proximity Camera Tremor**:
   - Add subtle screen-space rain streaks and low-frequency camera shake when standing or driving within `0.45 miles` of an `EF3+` vortex.
5. **3D Hail Core & Metallic Hood Pings**:
   - Add falling translucent hailstones in the rear-flank downdraft with metallic hail-on-hood sound effects when driving through the hail core.
6. **"NWS Post-Storm Damage Survey" Mode**:
   - After a tornado finishes its track, tap collapsed rubble or snapped trees in 3D to inspect an educational EF Damage Indicator card explaining why the storm earned its rating.
