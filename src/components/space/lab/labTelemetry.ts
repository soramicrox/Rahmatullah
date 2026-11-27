import {
  computeBodyPhysicsMetrics,
  computeSimVelocityToKmS,
  type CelestialBody,
  type CollisionMode,
  type PresetScenarioId,
} from '../solarPhysics';
import type {ActionDeltaSummary, PlanetInspectorData} from '../PlanetInspectorPanel';

export interface LabBodySummary {
  id: string;
  name: string;
  kind: CelestialBody['kind'];
  massEarth: number;
  distanceAuSim: number;
  orbitalVelocityKmS: number;
  orbitalPeriodDays: number;
  orbitalPeriodYears: number;
  equilibriumTempC: number;
  surfaceTempC: number;
  waterStatus: string;
  hp: number;
}

export interface LabSimulatorTelemetry {
  activePreset: PresetScenarioId;
  isPlaying: boolean;
  isRewinding: boolean;
  timeScale: number;
  gravityMultiplier: number;
  collisionsEnabled: boolean;
  collisionMode: CollisionMode;
  activeTool: string;
  simYearsDisplay: number;
  lastCollisionEnergyJ: number | null;
  inspectorData: PlanetInspectorData | null;
  actionSummary: ActionDeltaSummary | null;
  starCount: number;
  stars: LabBodySummary[];
  planets: LabBodySummary[];
  allBodiesCount: number;
}

export interface LabRecordedReading {
  id: string;
  label: string;
  detail: string;
  timestampLabel: string;
}

export function buildLabBodySnapshots(
  bodies: CelestialBody[],
  auWorldUnits: number,
  gravityMultiplier: number,
): {stars: LabBodySummary[]; planets: LabBodySummary[]} {
  const starBodies = bodies.filter((b) => b.kind === 'sun');
  const hostStar = starBodies[0];
  const secondaryStar = starBodies.length > 1 ? starBodies[1] : undefined;

  const toSummary = (body: CelestialBody): LabBodySummary => {
    const parentBody = body.parentId
      ? bodies.find((b) => b.id === body.parentId)
      : undefined;
    const metrics = computeBodyPhysicsMetrics(
      body,
      hostStar,
      parentBody,
      auWorldUnits,
      gravityMultiplier,
      secondaryStar,
    );
    const speedKmS =
      body.kind === 'sun'
        ? computeSimVelocityToKmS(
            Math.hypot(body.vx, body.vy, body.vz),
            auWorldUnits,
          )
        : metrics.orbitalVelocityKmS;

    return {
      id: body.id,
      name: body.name,
      kind: body.kind,
      massEarth: body.mass,
      distanceAuSim: metrics.distanceAu,
      orbitalVelocityKmS: speedKmS,
      orbitalPeriodDays: metrics.orbitalPeriodDays,
      orbitalPeriodYears: metrics.orbitalPeriodYears,
      equilibriumTempC: metrics.equilibriumTempC,
      surfaceTempC: metrics.surfaceTempC,
      waterStatus: metrics.waterStatus,
      hp: Math.round(body.hp ?? 100),
    };
  };

  const stars = starBodies.map(toSummary);
  const planets = bodies
    .filter((b) => b.kind === 'planet' || b.kind === 'dwarf')
    .map(toSummary);

  return {stars, planets};
}
