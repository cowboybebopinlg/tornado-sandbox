/**
 * @fileoverview Storm Chaser Vehicle Library & Calibrated Arcade Physics Profiles.
 *
 * Each vehicle has distinct speed, acceleration, cornering agility, off-road capability,
 * and tornado wind resistance, mapped to real 3D GLB assets in `public/models/`.
 */

export type ChaserVehicleId =
  | 'chaser-pickup'
  | 'dodge-charger'
  | 'caprice-patrol'
  | 'subawoo-rockies'
  | 'offroad-suv'
  | 'delorean-dmc12'
  | 'tron-light-runner'
  | 'hightech-bike'
  | 'fiat-8v-supersonic'
  | 'vintage-90s'
  | 'chevrolet-optra5';

export type VehicleBodyStyle = 'pickup' | 'muscle' | 'sedan' | 'hatchback' | 'suv';

export interface ChaserVehicleSpec {
  id: ChaserVehicleId;
  name: string;
  subtitle: string;
  bodyStyle: VehicleBodyStyle;
  accentColor: string;
  bodyColor: string;
  /** Path relative to `BASE_URL` (e.g. `models/vehicles/dodge_charger.glb`). */
  modelUrl: string;
  /** Target length in local truckGroup units (default ~4.6 so 0.085x = ~0.39 world units). */
  targetLocalLength: number;
  modelRotationY: number;
  /** Speedometer top speed in MPH on paved highways. */
  topSpeedMph: number;
  /** World-space highway top speed (units/sec). */
  maxRoadSpeedUnits: number;
  /** World-space off-road top speed (units/sec). */
  maxOffroadSpeedUnits: number;
  engineForce: number;
  brakeForce: number;
  reverseForce: number;
  /** Base yaw turn rate (rad/sec) for agile cornering. */
  turnRate: number;
  /** Lateral tire grip (higher = crisper cornering, lower = more drift). */
  lateralGrip: number;
  /** Centrifugal drift slip multiplier. */
  driftSlip: number;
  /** Multiplier on tornado RFD crosswind & vortex pull (lower = heavier/more planted). */
  windVulnerability: number;
  /** Display ratings (1-10) for the in-game Garage selector. */
  ratings: {
    speed: number;
    agility: number;
    offroad: number;
    windGrip: number;
  };
}

export const CHASER_VEHICLES: ChaserVehicleSpec[] = [
  {
    id: 'chaser-pickup',
    name: 'Doppler Pickup',
    subtitle: 'Balanced 4x4 Chaser',
    bodyStyle: 'pickup',
    accentColor: '#38bdf8',
    bodyColor: '#dc2626',
    modelUrl: 'models/racing/vehicle_truck_red.glb',
    targetLocalLength: 4.5,
    modelRotationY: Math.PI,
    topSpeedMph: 104,
    maxRoadSpeedUnits: 1.85,
    maxOffroadSpeedUnits: 1.45,
    engineForce: 4.4,
    brakeForce: 6.8,
    reverseForce: 1.8,
    turnRate: 2.05,
    lateralGrip: 12.0,
    driftSlip: 0.14,
    windVulnerability: 0.80,
    ratings: { speed: 6, agility: 7, offroad: 9, windGrip: 8 },
  },
  {
    id: 'tron-light-runner',
    name: 'Light Runner v3',
    subtitle: 'Sci-Fi Interceptor • Hyper Speed',
    bodyStyle: 'muscle',
    accentColor: '#22d3ee',
    bodyColor: '#06b6d4',
    modelUrl: 'models/vehicles/tron_light_runner.glb',
    targetLocalLength: 4.65,
    modelRotationY: Math.PI,
    topSpeedMph: 168,
    maxRoadSpeedUnits: 3.20,
    maxOffroadSpeedUnits: 1.45,
    engineForce: 7.5,
    brakeForce: 8.5,
    reverseForce: 2.4,
    turnRate: 2.65,
    lateralGrip: 15.0,
    driftSlip: 0.10,
    windVulnerability: 0.72,
    ratings: { speed: 10, agility: 10, offroad: 6, windGrip: 8 },
  },
  {
    id: 'hightech-bike',
    name: 'Apex Cyber Bike',
    subtitle: 'Superbike • Maximum Agility',
    bodyStyle: 'hatchback',
    accentColor: '#f43f5e',
    bodyColor: '#e11d48',
    modelUrl: 'models/vehicles/hightech_bike.glb',
    targetLocalLength: 3.3,
    modelRotationY: Math.PI,
    topSpeedMph: 158,
    maxRoadSpeedUnits: 3.00,
    maxOffroadSpeedUnits: 1.30,
    engineForce: 8.2,
    brakeForce: 8.8,
    reverseForce: 1.6,
    turnRate: 3.10,
    lateralGrip: 14.2,
    driftSlip: 0.12,
    windVulnerability: 1.15,
    ratings: { speed: 10, agility: 10, offroad: 5, windGrip: 4 },
  },
  {
    id: 'dodge-charger',
    name: '2007 Charger SRT8',
    subtitle: 'V8 Muscle • Top Speed & Drift',
    bodyStyle: 'muscle',
    accentColor: '#f59e0b',
    bodyColor: '#f59e0b',
    modelUrl: 'models/vehicles/dodge_charger.glb',
    targetLocalLength: 4.7,
    modelRotationY: 0,
    topSpeedMph: 148,
    maxRoadSpeedUnits: 2.78,
    maxOffroadSpeedUnits: 0.95,
    engineForce: 6.6,
    brakeForce: 7.5,
    reverseForce: 2.0,
    turnRate: 2.15,
    lateralGrip: 8.8,
    driftSlip: 0.24,
    windVulnerability: 0.92,
    ratings: { speed: 9, agility: 8, offroad: 4, windGrip: 6 },
  },
  {
    id: 'delorean-dmc12',
    name: 'DeLorean DMC-12',
    subtitle: 'Time-Chaser Classic • 88+ MPH',
    bodyStyle: 'muscle',
    accentColor: '#cbd5e1',
    bodyColor: '#94a3b8',
    modelUrl: 'models/vehicles/delorean_dmc12.glb',
    targetLocalLength: 4.5,
    modelRotationY: 0,
    topSpeedMph: 134,
    maxRoadSpeedUnits: 2.50,
    maxOffroadSpeedUnits: 1.05,
    engineForce: 5.7,
    brakeForce: 7.5,
    reverseForce: 2.0,
    turnRate: 2.25,
    lateralGrip: 11.5,
    driftSlip: 0.16,
    windVulnerability: 0.86,
    ratings: { speed: 8, agility: 8, offroad: 5, windGrip: 7 },
  },
  {
    id: 'fiat-8v-supersonic',
    name: 'Fiat 8V Supersonic',
    subtitle: 'Jet-Age Coupe • Smooth Aero',
    bodyStyle: 'muscle',
    accentColor: '#fb7185',
    bodyColor: '#f43f5e',
    modelUrl: 'models/vehicles/fiat_8v_supersonic.glb',
    targetLocalLength: 4.4,
    modelRotationY: Math.PI,
    topSpeedMph: 130,
    maxRoadSpeedUnits: 2.40,
    maxOffroadSpeedUnits: 1.00,
    engineForce: 5.5,
    brakeForce: 7.4,
    reverseForce: 1.9,
    turnRate: 2.30,
    lateralGrip: 12.0,
    driftSlip: 0.15,
    windVulnerability: 0.85,
    ratings: { speed: 8, agility: 9, offroad: 5, windGrip: 7 },
  },
  {
    id: 'caprice-patrol',
    name: 'Caprice Highway Patrol',
    subtitle: 'Pursuit Sedan • High-Speed Control',
    bodyStyle: 'sedan',
    accentColor: '#60a5fa',
    bodyColor: '#1e293b',
    modelUrl: 'models/vehicles/caprice_patrol.glb',
    targetLocalLength: 4.65,
    modelRotationY: 0,
    topSpeedMph: 138,
    maxRoadSpeedUnits: 2.55,
    maxOffroadSpeedUnits: 1.15,
    engineForce: 6.0,
    brakeForce: 7.8,
    reverseForce: 2.0,
    turnRate: 2.35,
    lateralGrip: 13.0,
    driftSlip: 0.14,
    windVulnerability: 0.82,
    ratings: { speed: 9, agility: 9, offroad: 5, windGrip: 8 },
  },
  {
    id: 'subawoo-rockies',
    name: 'Subawoo Rockies AWD',
    subtitle: 'Rally AWD • Dirt & Road Grip',
    bodyStyle: 'hatchback',
    accentColor: '#34d399',
    bodyColor: '#10b981',
    modelUrl: 'models/vehicles/subawoo_rockies.glb',
    targetLocalLength: 4.35,
    modelRotationY: Math.PI,
    topSpeedMph: 124,
    maxRoadSpeedUnits: 2.28,
    maxOffroadSpeedUnits: 1.65,
    engineForce: 5.8,
    brakeForce: 7.6,
    reverseForce: 2.0,
    turnRate: 2.75,
    lateralGrip: 14.5,
    driftSlip: 0.10,
    windVulnerability: 0.84,
    ratings: { speed: 8, agility: 10, offroad: 9, windGrip: 7 },
  },
  {
    id: 'vintage-90s',
    name: '90s Street Coupe',
    subtitle: 'Retro Cruiser • Playful Drift',
    bodyStyle: 'sedan',
    accentColor: '#c084fc',
    bodyColor: '#9333ea',
    modelUrl: 'models/vehicles/vintage_90s.glb',
    targetLocalLength: 4.45,
    modelRotationY: Math.PI,
    topSpeedMph: 115,
    maxRoadSpeedUnits: 2.10,
    maxOffroadSpeedUnits: 1.00,
    engineForce: 4.9,
    brakeForce: 7.1,
    reverseForce: 1.9,
    turnRate: 2.20,
    lateralGrip: 9.5,
    driftSlip: 0.20,
    windVulnerability: 0.90,
    ratings: { speed: 7, agility: 8, offroad: 5, windGrip: 6 },
  },
  {
    id: 'chevrolet-optra5',
    name: '2005 Chevy Optra5',
    subtitle: 'Compact Hatch • Nimble Street',
    bodyStyle: 'hatchback',
    accentColor: '#38bdf8',
    bodyColor: '#0ea5e9',
    modelUrl: 'models/vehicles/chevrolet_optra5.glb',
    targetLocalLength: 4.3,
    modelRotationY: 0,
    topSpeedMph: 108,
    maxRoadSpeedUnits: 1.95,
    maxOffroadSpeedUnits: 1.15,
    engineForce: 4.7,
    brakeForce: 7.4,
    reverseForce: 1.9,
    turnRate: 2.45,
    lateralGrip: 13.0,
    driftSlip: 0.11,
    windVulnerability: 0.92,
    ratings: { speed: 6, agility: 9, offroad: 6, windGrip: 7 },
  },
  {
    id: 'offroad-suv',
    name: '2026 Honda Passport',
    subtitle: 'All-Terrain SUV • Storm-Planted',
    bodyStyle: 'suv',
    accentColor: '#a78bfa',
    bodyColor: '#6366f1',
    modelUrl: 'models/vehicles/honda_passport.glb',
    targetLocalLength: 4.6,
    modelRotationY: Math.PI,
    topSpeedMph: 100,
    maxRoadSpeedUnits: 1.78,
    maxOffroadSpeedUnits: 1.65,
    engineForce: 4.1,
    brakeForce: 7.0,
    reverseForce: 1.8,
    turnRate: 1.95,
    lateralGrip: 12.8,
    driftSlip: 0.09,
    windVulnerability: 0.52,
    ratings: { speed: 7, agility: 6, offroad: 10, windGrip: 10 },
  },
];

export function getChaserVehicleById(id: string): ChaserVehicleSpec {
  return CHASER_VEHICLES.find((v) => v.id === id) ?? CHASER_VEHICLES[0];
}
