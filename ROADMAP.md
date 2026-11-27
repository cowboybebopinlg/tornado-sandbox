# 🗺️ Tornado Alley 3D Sandbox — Next Steps & Product Roadmap

This roadmap outlines high-impact educational, gameplay, and technical enhancements for upcoming iterations.

---

## Phase 1: Storm Chaser Gameplay & Mission Objectives (Kid Engagement)
1. **Deployable Weather Probes ("Turtle" Pods / Dorothy Mode)**:
   - Let the player drive ahead of the tornado's path, park on the highway, and press a **`📡 DEPLOY WEATHER PROBE`** button to drop an armored sensor pod on the road.
   - If the tornado core passes directly over the deployed probe, reward the player with an unlockable **"Inside the Vortex Telemetry Badge"** showing peak core wind speed, pressure drop (`mb`), and updraft velocity!
2. **Procedural Web Audio & Doppler Siren Soundscape**:
   - Synthesize zero-asset Web Audio API sound effects:
     - Pickup truck V8 engine rumble (pitch-modulated by `telemetry.chaser.engineRpm`), dirt gravel crunch when off-road, and wind roar that grows louder as `distanceToTornadoMiles` drops below 1 mile.
     - Distant town tornado warning sirens and thunderclaps synced to `lightningLight` flashes.
3. **Photo & Radar Snapshot Scrapbook**:
   - Add a **`📸 SNAP CHASER PHOTO`** camera button in `1st-Person Dash View` that captures a screenshot from the windshield with a timestamp/wind-speed stamp so your son can collect photos of all 15 historical storms.

---

## Phase 2: Enhanced 3D Tornado Visuals & Multi-Vortex Physics
1. **Visible Sub-Vortices & Horizontal Vortices**:
   - For famous multi-vortex giants (*El Reno 2013*, *Joplin 2011*, *Tuscaloosa 2011*, *Jarrell 1997*, *Xenia 1974*), orbit 2–4 smaller secondary suction funnels around the main condensation wall.
2. **Dynamic Funnel Morphing Along the Track (`Rope → Cone → Wedge → Rope-Out`)**:
   - Smoothly morph the GLSL vertex shader taper curve (`radiusScale`) based on `widthYardsAtPoint` so the funnel visually starts as a skinny twisting rope at touchdown, balloons into a dark flat-bottomed wedge at peak intensity, and stretches into a contorted rope during dissipation.
3. **Power Flash (Blue-Green Transformer Arcs) at Night**:
   - When an `EF2+` tornado lifts houses or water towers along a road at night/dusk, trigger bright cyan-green electrical transformer power flashes at ground level.

---

## Phase 3: Expanded Historical & Educational Features
1. **Interactive U.S. Map Selector View**:
   - Alongside the Netflix 3D Turnstile, offer an interactive U.S. "Tornado Alley & Dixie Alley" pin map showing where each of the 15 historical storms occurred geographically.
2. **"Build-Your-Own Historical Outbreak" Custom Track Drawer**:
   - Allow drawing a custom waypoint path directly across the OpenStreetMap terrain, setting the EF rating at each waypoint, and testing how long it takes to chase it in the pickup truck.
3. **Progressive Web App (PWA) Offline Support**:
   - Add a service worker and manifest so the app can be installed to an iPad, Android tablet, or phone home screen with cached terrain and storm data.
