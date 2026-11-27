# Tornado Alley 3D Sandbox — Architecture & SOLID Engineering Guide

## 1. Mission & Target Audience
**Tornado Alley 3D Sandbox** is an interactive, mobile-first 3D historical weather, radar, and storm-chasing application built for a **9-year-old audience**. It combines real-world NOAA historical tornado tracks, USGS digital elevation models, OpenStreetMap vector highways/buildings, and archived WSR-88D NEXRAD radar scans with an arcade-style **Storm Chaser Pickup Truck** driving experience.

---

## 2. SOLID Architectural Diagram

```mermaid
flowchart TD
  subgraph React_UI ["React Material 3 Mobile & Game UI (src/components/)"]
    App["App.tsx (Root State Synchronizer)"]
    Modal["StormSelectorModal.tsx (3D Turnstile, US Map & Custom Builder)"]
    Scrapbook["ScrapbookModal.tsx (Stamped Photo Gallery)"]
    Drawer["ControlDrawer.tsx (Map/Learning Dock & Arcade Driving HUD)"]
    HUD["TopTelemetryHud.tsx (Location Pill & Right-Edge Map FABs)"]
    Slider["MaterialSlider.tsx (Reusable M3 Touch Slider)"]
  end

  subgraph Contracts ["Domain Contracts & Historical Data (src/types/ & src/data/)"]
    Types["sandbox.ts (Immutable Domain Interfaces)"]
    Data["historicalTornadoes.ts (15 NOAA Storms, Dossiers & Cone Profiles)"]
  end

  subgraph Services ["Zero-API-Key Geospatial, Weather & Audio Services (src/services/)"]
    Geo["GeoProjection.ts (Web Mercator EPSG:3857 & WGS84 Math)"]
    Tiles["MapTileService.ts (OSM / CARTO / Esri Tile Mosaic)"]
    DEM["ElevationTileService.ts (AWS Terrarium USGS/SRTM DEM)"]
    OSM["OverpassMapService.ts (Live OSM Highways, Buildings & Towers)"]
    NEXRAD["NoaaRadarService.ts (Historical NOAA/IEM WMS-T Radar Scans)"]
    Audio["StormAudioService.ts (Procedural Web Audio Engine, Wind & Sirens)"]
  end

  subgraph Engine ["Three.js 3D Simulation Engine (src/engine/)"]
    SM["SceneManager.ts (Scene Facade, Power Flashes & Photo Capture)"]
    Vortex["VortexSystem.ts (GLSL Rope-to-Wedge Funnel & Multi-Vortex Sub-Funnels)"]
    Road["RoadNetworkSystem.ts (3D Highways, Curbs & Surface Queries)"]
    Cone["ConeLifespanSystem.ts (3D Variable-Width Cone Swath Envelope)"]
    Chaser["StormChaserSystem.ts (Multi-Node Pickup GLB, Physics & Vortex Lift)"]
    Probe["WeatherProbeSystem.ts (Deployable Turtle Pod & Core Telemetry)"]
    Props["PropPhysicsSystem.ts (OSM Footprints & EF Lift Thresholds)"]
    Overlay["WeatherOverlaySystem.ts (3D NEXRAD Drape, Hook Disc & Wind Arrows)"]
    Labels["MapLabelSystem.ts (3D Town Landmark & Highway Shield Sprites)"]
    Factory["BuildingGeometryFactory.ts (Houses, Barns/Silos, Water Towers, Trees)"]
  end

  App --> Modal
  App --> Scrapbook
  App --> Drawer
  App --> Audio
  Drawer --> HUD
  Drawer --> Slider
  App --> SM
  SM --> Vortex
  SM --> Road
  SM --> Cone
  SM --> Chaser
  SM --> Probe
  SM --> Props
  SM --> Overlay
  SM --> Labels
  Props --> Factory
  Chaser --> Road
  Props --> Road
  SM --> Geo
  SM --> Tiles
  SM --> DEM
  SM --> OSM
  SM --> NEXRAD
  Modal --> Geo
  Modal --> Tiles
  Modal --> NEXRAD
```

---

## 3. SOLID Principles in Practice

1. **Single Responsibility Principle (SRP)**:
   - Every service in `src/services/` handles exactly one external geospatial protocol (`GeoProjection`, `MapTileService`, `ElevationTileService`, `OverpassMapService`, `NoaaRadarService`).
   - Every 3D subsystem in `src/engine/` manages a single visual or physical domain (`VortexSystem`, `RoadNetworkSystem`, `ConeLifespanSystem`, `StormChaserSystem`, `PropPhysicsSystem`, `WeatherOverlaySystem`, `MapLabelSystem`, `BuildingGeometryFactory`).
2. **Open/Closed Principle (OCP)**:
   - Adding a 16th historical storm requires only appending a `HistoricalTornado` record to `src/data/historicalTornadoes.ts`. The 3D turnstile, dossier tabs, cone lifespan envelope, USGS DEM loader, Overpass highway extractor, and NOAA NEXRAD time-slider adapt automatically.
3. **Dependency Inversion Principle (DIP)**:
   - React UI components never import Three.js classes, and Three.js subsystems never import React state. Both depend strictly on `src/types/sandbox.ts`.

---

## 4. Physical & Temporal Scale Calibration (`11.0 World Units = 1.0 Mile`)
- **Overhead Map Mode**: Buildings (`1.0x`) and replay speed (`0.055/sec`) are scaled for tabletop geographic clarity across the 10×10-mile (`110×110` unit) sector.
- **Storm Chaser Ground Mode**:
  - **Physical Scale**: The multi-node pickup truck (`TRUCK_SCALE = 0.085`, `~0.41` units long) drives inside a single lane of our `1.44`-unit-wide two-lane highways. Roadside houses (`0.28x`) stand ~2.3× taller than the truck cab, water towers stand ~7× taller, and the tornado funnel towers `38+` units high (**250× taller than the pickup truck**).
  - **Temporal Scale**: Pickup top highway speed is calibrated to `1.05 units/sec` (`85 MPH`), while tornado translation slows to `0.0068/sec` (`~35 MPH`), allowing realistic highway pacing, intersection turns, and intercepts.
