# 🌪️ Tornado Alley 3D Sandbox

An interactive, mobile-first **3D Historical Tornado Explorer, Weather Radar Laboratory & Storm Chaser Driving Simulator** designed for young storm chasers (ages 8–12+). Built with **Vite, React 19, TypeScript, Tailwind CSS v4, and Three.js**.

---

## ✨ Core Features

1. **Netflix-Style 3D Coverflow Turnstile, U.S. Pin Map & Custom Outbreak Builder (`15 Iconic NOAA Storms`)**:
   - Spin through 15 famous historical tornadoes (*Bridge Creek–Moore 1999*, *El Reno 2013*, *Great Tri-State 1925*, *Joplin 2011*, *Tuscaloosa–Birmingham 2011*, *Greensburg 2007*, *Moore 2013*, *Hackleburg–Phil Campbell 2011*, *Smithville 2011*, *Mayfield Quad-State 2021*, *Hallam 2.5-Mile Wedge 2004*, *Jarrell 1997*, *1991 Andover F5*, *1974 Xenia Super Outbreak*, and *Kissimmee 1998*), explore them on an interactive **U.S. Tornado Alley & Dixie Alley Map**, or draw your own custom tornado path in **Build Storm** mode!
   - Tapping a card opens an in-depth **Historical Dossier & Startup Launchpad** featuring kid-friendly meteorology, how the storm changed science, a minute-by-minute timeline, a **Cone Width Lifespan Profile**, archived NOAA NEXRAD radar scans, and customizable startup options.

2. **Dynamic 3D Tornado Physics, Multi-Vortex Sub-Funnels & Power Flashes**:
   - Real-time GLSL funnel morphing (`Rope → Cone → Wedge → Rope-Out`), orbiting multi-vortex suction sub-funnels, and cyan-green electrical transformer power flashes when buildings are lifted.

3. **Real-World Zero-API-Key GIS & Cartography**:
   - **Live Map Basemaps (`MapTileService.ts`)**: Drapes real **OpenStreetMap Street Tiles**, **Esri World Satellite Imagery**, or **CARTO Dark Radar Tiles** directly onto the 3D terrain mesh around each storm's real WGS84 GPS coordinates.
   - **Real USGS / NASA SRTM Terrain Elevation (`ElevationTileService.ts`)**: Decodes AWS Open Data Mapzen Terrarium DEM heightmaps into true meters and feet above sea level (`ft ASL`).
   - **Real OpenStreetMap Highways, Buildings, Water Towers, Barns & Woodlands (`OverpassMapService.ts`)**: Queries live OpenStreetMap vector geometries via the Overpass API to extrude 3D drivable highways and place 3D houses, red farm barns with grain silos, municipal water towers, and evergreen pine forests at actual mapped locations.

4. **Archived NOAA WSR-88D NEXRAD Doppler Radar (`NoaaRadarService.ts`)**:
   - Streams time-enabled historical NEXRAD Base Reflectivity (`nexrad-n0r-wmst`) scans from the Iowa Environmental Mesonet (IEM) / NOAA archive at the exact UTC timestamps of tornado touchdown and peak intensity (`KTLX`, `KSGF`, `KBMX`, `KDDC`, `KGRK`, `KHTX`, `KGWX`, `KPAH`, `KOAX`, `KMLB`), plus 3D Vortex Hook-Echo Scanners, 3D Inflow Wind Arrows, and EF Damage Swath Heatmaps.

5. **Life-Size "Storm Chaser Mode" Arcade Pickup Truck, Weather Probes & Audio (`StormChaserSystem.ts`, `WeatherProbeSystem.ts`, `StormAudioService.ts`)**:
   - Hop into a 3D multi-node **Off-Road Storm Chaser Pickup Truck** (`/models/chaser_pickup.glb`) on the 3D highway network at true life-size street scale!
   - **Deployable Weather Probes**: Drop an armored "Turtle" sensor pod ahead of the storm to unlock **Inside the Vortex Telemetry** (peak core wind, pressure drop `mb`, updraft MPH).
   - **Procedural Web Audio & Photo Scrapbook**: Live synthesized V8 engine rumble, off-road gravel crunch, wind roar, thunder, warning sirens, plus a **`📸 Snap`** camera saving telemetry-stamped photos to your local Scrapbook!
   - **PWA Installable**: Includes `manifest.webmanifest` and service worker for tablet/phone home-screen installation.

---

## 🚀 Local Development

```bash
npm install
npm run dev
```

- **Typecheck & Production Build**: `npm run build`
- **Linter (`oxlint`)**: `npm run lint`

---

## 📚 Documentation Index
- **[ARCHITECTURE.md](./ARCHITECTURE.md)**: SOLID design breakdown, Mermaid component graph, and mobile GPU guardrails.
- **[LLM_CONTEXT.md](./LLM_CONTEXT.md)**: Structured AI agent reference, module boundaries, invariants, and extension recipes.
- **[ROADMAP.md](./ROADMAP.md)**: Prioritized next steps and future feature roadmap.
