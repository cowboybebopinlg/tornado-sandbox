# LLM_CONTEXT.md — AI Agent & Code Assistant Reference

> **Purpose**: Structured, machine-parseable context file designed for LLMs and coding agents working in `tornado-sandbox`. Read this file first to understand invariants, file responsibilities, and extension recipes without scanning the entire repository.

## 1. Environment & Build Invariants
- **Framework**: Vite 8 + React 19 + TypeScript 7 + Tailwind CSS v4 + Three.js (`0.187.0`).
- **Node Binary Path on Host**: `/home/eric/.local/bin/node` and `/home/eric/.local/bin/npm`.
- **TypeScript Strict Module Rule**: `tsconfig.app.json` enforces `"verbatimModuleSyntax": true`.
  - **CRITICAL INVARIANT**: Every import from `src/types/sandbox.ts` (or any type-only export) **MUST** use `import type { ... } from '...'`. Using value imports for interfaces will pass Vite transform but crash the browser at runtime with an ES module `SyntaxError` (white screen).
- **Verification Command**:
  ```bash
  export PATH="/home/eric/.local/bin:$PATH"
  npm run build
  ```

## 2. File Map & Module Boundaries

| File Path | Layer | Primary Responsibility |
| :--- | :--- | :--- |
| `src/types/sandbox.ts` | Contracts | All shared TypeScript interfaces (`HistoricalTornado`, `TornadoWaypoint`, `WeatherSettings`, `TerrainSettings`, `LiveTelemetry`, `MapBasemapStyle`). |
| `src/data/historicalTornadoes.ts` | Data | 15 curated NOAA historical tornadoes with real WGS84 `centerGeo`, `mapZoom`, GPS `path` waypoints (including `widthYardsAtPoint` cone diameter profiles), town landmarks, NEXRAD radar archive metadata, and in-depth historical dossiers (`dossier`). Also exports `EF_SCALE_GUIDE`. |
| `src/services/GeoProjection.ts` | Service | Pure Web Mercator (`EPSG:3857`) & WGS84 math: `latLonToFractionalTile`, `fractionalTileToLatLon`, `worldToGeo`, `latLonToWorld`, `getWorldBoundingBox`, `formatGps`. |
| `src/services/MapTileService.ts` | Service | Fetches free, no-API-key 256×256 map tiles (`osm-standard`, `carto-dark`, `esri-satellite`) and composites a 3×3 `THREE.CanvasTexture` mosaic for 3D terrain draping. |
| `src/services/ElevationTileService.ts` | Service | Fetches free AWS Mapzen Terrarium DEM elevation tiles (`s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`), decodes RGB into real meters/feet above sea level, and resamples onto the 97×97 3D terrain grid. |
| `src/services/NoaaRadarService.ts` | Service | Fetches real historical NOAA / Iowa Environmental Mesonet (IEM) WSR-88D NEXRAD Base Reflectivity (`nexrad-n0r-wmst`) WMS-T scans for each storm's exact UTC timestamp sequence (`1999-05-03T23:55:00Z`, etc.) and 3×3 tile bounding box, with reconstructed supercell hook-echo fallback for pre-1995 storms. |
| `src/services/StormAudioService.ts` | Service | Zero-asset Web Audio API synthesizer generating V8 engine RPM rumble, off-road gravel crunch, proximity-scaled wind roar, distant Civil Defense sirens, thunderclaps, power-flash zaps, and probe intercept chimes. |
| `src/services/OverpassMapService.ts` | Service | Queries the free OpenStreetMap Overpass API for real vector highways (`highway=*`), real building footprints (`building=*`), real municipal water towers/silos (`man_made=water_tower|silo`), real farm barns, and real woodland polygons (`natural=wood|tree`, `landuse=forest|farmland`). |
| `src/engine/BuildingGeometryFactory.ts` | 3D Engine | Pure factory building vertex-colored `THREE.BufferGeometry` for `house`, `barn`, `tower` (water tower), and `tree`. |
| `src/engine/RoadNetworkSystem.ts` | 3D Engine | Extrudes 3D terrain-following concrete shoulders, asphalt road decks, and yellow highway stripes from `RoadSegment[]`, computes roadside lot setbacks (`sampleRoadsideLot`), and exposes `sampleChaserVehiclePose` for Storm Chaser driving mode. |
| `src/engine/ConeLifespanSystem.ts` | 3D Engine | Renders a variable-width 3D cone lifespan envelope ribbon and historical width footprint rings along the tornado's ground track (`widthYardsAtPoint`) from touchdown birth to peak wedge to rope-out. |
| `public/models/chaser_pickup.glb` | 3D Asset | CC0 1.0 Public Domain binary glTF 2.0 Storm Chaser Pickup Truck with open driver cab, steering wheel, dashboard console, radar laptop, sloped red hood, A-pillars, off-road tires, and rear mobile Doppler radar dome. |
| `src/engine/StormChaserSystem.ts` | 3D Engine | True arcade 2D vehicle physics (`W/A/S/D` + dual-thumb mobile steering & pedals) for `/models/chaser_pickup.glb`: Ackermann steering kinematics, paved highway vs. off-road dirt traction (`RoadNetworkSystem.queryNearestRoad`), vortex wind buffeting, 360° touch free-look, and **1st-Person Dash View** / **3rd-Person Truck View**. |
| `src/engine/WeatherProbeSystem.ts` | 3D Engine | Deployable armored "Turtle / Dorothy" weather probe mesh with pulsing beacon ring and vortex core intercept telemetry (`peakProbeWindMph`, `lowestProbePressureMb`, `maxUpdraftMph`). |
| `src/engine/MapLabelSystem.ts` | 3D Engine | Renders 3D floating town landmark banners (`📍 Bridge Creek, OK`) and highway route shields (`🛣️ I-44`, `🛣️ US-81`) across the 3D terrain. |
| `src/engine/VortexSystem.ts` | 3D Engine | GLSL funnel shader with dynamic `uWedgeFactor` (`Rope → Cone → Wedge → Rope-Out`) morphing, orbiting multi-vortex suction sub-funnels, rotating supercell wall cloud mesh, instanced rain curtain streaks, and ground dust skirt. |
| `src/engine/WeatherOverlaySystem.ts` | 3D Engine | 3D meteorological overlays: NEXRAD Doppler hook-echo radar shader (`radar`), 3D inflow wind arrows (`wind`), and Tornadic Debris Signature rings (`debris`, `swath`). |
| `src/engine/PropPhysicsSystem.ts` | 3D Engine | Road-aware and settlement-zoned placement of 280 instanced structures/trees, EF lift resistance (`tree: EF1`, `house/barn: EF2`, `tower: EF3`), airborne vortex trajectories, and transformer `powerFlashPos` triggers. |
| `src/engine/SceneManager.ts` | 3D Facade | Owns `THREE.Scene`, `WebGLRenderer`, `OrbitControls`, terrain displacement, ground swath scarring, OSM tile texture application, pointer raycasting, power-flash lighting, windshield photo capture, and telemetry emission. |
| `src/components/StormSelectorModal.tsx` | UI (M3) | Full-screen Netflix-style 3D Coverflow Turnstile browser (`Stage A`), **Interactive U.S. Map** (`UsStormMapSelector.tsx`), **Custom Outbreak Builder** (`CustomOutbreakBuilder.tsx`), and Historical Dossier Launchpad (`Stage B`). |
| `src/components/ScrapbookModal.tsx` | UI (M3) | Local-storage gallery of stamped Storm Chaser screenshots captured from the 3D camera. |
| `src/components/TopTelemetryHud.tsx` | UI (M3) | Mobile mapping-style top location/storm pill + right-edge vertical floating action button (FAB) column (`Center`, `Street/Sat/Dark`, `Radar`, `Reset`, `Audio`, `Photos`). |
| `src/components/MaterialSlider.tsx` | UI (M3) | Reusable Material Design 3 touch range slider card. |
| `src/components/ControlDrawer.tsx` | UI (M3) | Dual-mode bottom interface: (1) Clean 5-button Map & Learning dock in overhead 3D view; (2) Dual-thumb Arcade Driving Game Controller (`LEFT`/`RIGHT` steering + `BRAKE`/`GAS` pedals + `Dash`/`Truck` camera toggle) in Storm Chaser Mode. |
| `src/App.tsx` | Root | Mounts fullscreen 3D viewport container and wires React state callbacks to `SceneManager`. |

## 3. Common Extension Recipes for Agents

### Recipe A: Adding a New Historical Tornado
1. Open `src/data/historicalTornadoes.ts`.
2. Add an entry to `HISTORICAL_TORNADOES` with:
   - `centerGeo: { lat, lon }` set to the midpoint of the historical track.
   - `mapZoom`: `12` for short tracks (<20 mi), `11` for medium tracks (20–45 mi), `9`–`10` for long tracks (80+ mi).
   - `path`: Array of 4–6 `TornadoWaypoint` items with normalized `x, z` in `[-42, 42]`, real `lat, lon`, `landmark` name, and `intensityScale`.

### Recipe B: Adding a New 3D Building or Vehicle Type
1. Add the new category literal to `PropCategory` in `src/types/sandbox.ts`.
2. Add a static geometry builder method in `src/engine/BuildingGeometryFactory.ts` using `paintGeometryColors` + `mergeGeometries`.
3. Register the instanced mesh and its `minEfToLift` threshold (`0`–`5`) in `src/engine/PropPhysicsSystem.ts`.

### Recipe C: Adding a New Weather Overlay
1. Add the mode identifier to `WeatherOverlayMode` in `src/types/sandbox.ts`.
2. Implement the Three.js mesh/shader toggle and `update()` step in `src/engine/WeatherOverlaySystem.ts`.
3. Add a filter chip in `src/components/TopTelemetryHud.tsx` and an explainer card in `src/components/ControlDrawer.tsx` (`activeTab === 'radar'`).
