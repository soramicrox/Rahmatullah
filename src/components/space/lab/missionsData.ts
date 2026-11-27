import type {PresetScenarioId} from '../solarPhysics';

export type MissionId =
  | 'mission-01'
  | 'mission-02'
  | 'mission-03'
  | 'mission-04'
  | 'mission-05'
  | 'mission-06';

export interface MissionStep {
  id: string;
  title: string;
  instruction: string;
  controlHintDesktop: string;
  controlHintMobile: string;
  whatToObserve: string;
  conceptNote: string;
  confirmationLabel: string;
}

export interface MissionDefinition {
  id: MissionId;
  number: string;
  title: string;
  topic: string;
  estimatedTime: string;
  requiredPreset: PresetScenarioId;
  requiredPresetLabel: string;
  shortDescription: string;
  learningObjective: string;
  scientificQuestion: string;
  hypothesisPrompt: string;
  steps: MissionStep[];
  conceptSummary: string[];
  scientificCaveat: string;
  completionTakeaway: string;
}

export interface SolarReferenceRow {
  id: string;
  name: string;
  realDistanceAu: number;
  realPeriodLabel: string;
  realOrbitalSpeedKmS: number;
}

/**
 * Real astronomical reference values for Mission 02 comparison against
 * the simulator's compressed outer-planet orbital layout.
 */
export const REAL_SOLAR_REFERENCE: ReadonlyArray<SolarReferenceRow> = [
  {id: 'mercury', name: 'Mercury', realDistanceAu: 0.39, realPeriodLabel: '88.0 d', realOrbitalSpeedKmS: 47.4},
  {id: 'venus', name: 'Venus', realDistanceAu: 0.72, realPeriodLabel: '224.7 d', realOrbitalSpeedKmS: 35.0},
  {id: 'earth', name: 'Earth', realDistanceAu: 1.0, realPeriodLabel: '365.25 d (1.00 yr)', realOrbitalSpeedKmS: 29.8},
  {id: 'mars', name: 'Mars', realDistanceAu: 1.52, realPeriodLabel: '687.0 d (1.88 yr)', realOrbitalSpeedKmS: 24.1},
  {id: 'jupiter', name: 'Jupiter', realDistanceAu: 5.2, realPeriodLabel: '11.86 yr', realOrbitalSpeedKmS: 13.1},
  {id: 'saturn', name: 'Saturn', realDistanceAu: 9.58, realPeriodLabel: '29.45 yr', realOrbitalSpeedKmS: 9.7},
  {id: 'uranus', name: 'Uranus', realDistanceAu: 19.2, realPeriodLabel: '84.0 yr', realOrbitalSpeedKmS: 6.8},
  {id: 'neptune', name: 'Neptune', realDistanceAu: 30.1, realPeriodLabel: '164.8 yr', realOrbitalSpeedKmS: 5.4},
] as const;

export const ASTRONOMY_MISSIONS: ReadonlyArray<MissionDefinition> = [
  {
    id: 'mission-01',
    number: '01',
    title: 'Gravity & Inertia',
    topic: 'Newtonian Gravitation & Inertia',
    estimatedTime: '4–6 min',
    requiredPreset: 'solar',
    requiredPresetLabel: 'Solar System (Tata Surya)',
    shortDescription:
      'Test how planetary orbits respond when universal gravity is removed or amplified.',
    learningObjective:
      'Compare the motion of orbiting planets at default gravity (1.0× G), zero gravity (0.0× G), and increased gravity (2.0× G).',
    scientificQuestion:
      'What happens to planetary motion when gravitational influence changes?',
    hypothesisPrompt:
      'Before changing gravity, predict: if gravity drops to 0×, will planets freeze in place or keep moving?',
    steps: [
      {
        id: 'm1-s1',
        title: 'Establish Default 1.0× Baseline',
        instruction:
          'Ensure the simulation is playing at default gravity (1.00× G). Click Earth (Bumi) or watch the inner planets complete steady curved paths.',
        controlHintDesktop: 'Top Bar → Play (Putar) & Gravity slider at 1.00× G',
        controlHintMobile: 'Top Bar → Putar · Menu → Kontrol Simulasi → Gravitasi 1.00×',
        whatToObserve:
          'Planets curve continuously around the Sun at nearly steady orbital speeds.',
        conceptNote:
          'A stable orbit balances forward tangential inertia against the Sun’s inward gravitational pull.',
        confirmationLabel: 'I observed default 1.0× motion',
      },
      {
        id: 'm1-s2',
        title: 'Disable Gravity (0.00× G)',
        instruction:
          'Drag the Gravity (G) slider down to 0.00× and watch the planets for several seconds (enable Trails in View if helpful).',
        controlHintDesktop: 'Top Bar → Gravitasi slider → 0.00× G',
        controlHintMobile: 'Menu → Kontrol Simulasi → Gravitasi (G) → 0.00×',
        whatToObserve:
          'Planets do not stop! Each planet flies outward along a straight tangent line as distance from the Sun climbs.',
        conceptNote:
          'Newton’s First Law (inertia): without an inward gravitational force to bend its path, a moving body continues in a straight line at constant velocity.',
        confirmationLabel: 'I observed straight-line inertial motion at 0×',
      },
      {
        id: 'm1-s3',
        title: 'Restore Gravity & Test 2.00× G',
        instruction:
          'Reset the Solar System scenario (or restore gravity to 1.00×), then raise Gravity (G) toward 2.00× and observe how orbits deform.',
        controlHintDesktop: 'Top Bar → Reset or 1× button → raise Gravitasi slider to 2.00× G',
        controlHintMobile: 'Menu → Reset Simulasi → Kontrol Simulasi → Gravitasi 2.00×',
        whatToObserve:
          'Stronger inward pull bends trajectories sharply inward, creating tighter, faster elliptical paths.',
        conceptNote:
          'Higher G increases inward centripetal acceleration (F = GMm/r²), so existing speeds are no longer high enough to maintain wide circular orbits.',
        confirmationLabel: 'I compared 0× and 2× gravity behavior',
      },
    ],
    conceptSummary: [
      'Gravity acts as the inward centripetal force that continuously bends a planet’s path into an orbit.',
      'Inertia keeps a planet moving forward; disabling gravity removes the inward bend, so the planet travels in a straight tangent line rather than stopping.',
      'Increasing gravity above 1× strengthens inward pull, pulling planets into tighter, faster, and more eccentric orbits.',
    ],
    scientificCaveat:
      'In this simulation, outer-planet distances are visually compressed and planetary masses/radii are scaled for clarity, but the orbital response to changing G reflects Newtonian inertia and gravity.',
    completionTakeaway:
      'Orbits exist because inertia carries planets forward while gravity continuously curves their trajectories inward.',
  },
  {
    id: 'mission-02',
    number: '02',
    title: "Kepler's Third Law",
    topic: 'Orbital Distance & Period',
    estimatedTime: '5–7 min',
    requiredPreset: 'solar',
    requiredPresetLabel: 'Solar System (Tata Surya)',
    shortDescription:
      'Inspect inner and outer planets to uncover the relationship between orbital radius, speed, and orbital period.',
    learningObjective:
      'Compare simulated orbital distance, orbital speed, and derived period across planets at different distances from the Sun.',
    scientificQuestion:
      'Why do planets farther from their star generally take longer to complete an orbit?',
    hypothesisPrompt:
      'Compare Mercury, Earth, and Jupiter: does a farther planet only have a longer track, or does it also move more slowly?',
    steps: [
      {
        id: 'm2-s1',
        title: 'Inspect an Inner Planet (Mercury or Earth)',
        instruction:
          'Click Mercury (Merkurius) or Earth (Bumi) in the 3D scene to open its Inspector panel, then capture its live simulated telemetry below.',
        controlHintDesktop: 'Click planet in 3D (or Search box) → check Orbit tab',
        controlHintMobile: 'Tap planet in 3D (or Menu → Cari) → view Inspector sheet',
        whatToObserve:
          'Inner planets sit close to the Sun (~0.45–1.00 AU in sim) and move quickly (~30–45 km/s).',
        conceptNote:
          'Closer to the Sun, gravitational pull is stronger, requiring higher orbital speed to remain in orbit.',
        confirmationLabel: 'I inspected an inner planet reading',
      },
      {
        id: 'm2-s2',
        title: 'Inspect an Outer Planet (Jupiter, Saturn, or Neptune)',
        instruction:
          'Select Jupiter, Saturn (Saturnus), or Neptune (Neptunus) and capture its reading. Compare simulated distance/period against the Real Astronomical Reference table.',
        controlHintDesktop: 'Search or zoom out & click Jupiter/Saturn/Neptune',
        controlHintMobile: 'Menu → Search planet name → Capture Reading below',
        whatToObserve:
          'Outer planets travel much more slowly and take dramatically longer to complete one orbit—and notice the simulator compresses outer AU distances relative to real astronomy.',
        conceptNote:
          'Two effects combine in Kepler’s Third Law (T² ∝ a³): farther orbits have a larger circumference (2πr) AND lower orbital velocity (v = √(GM/r)).',
        confirmationLabel: 'I compared inner vs. outer planet telemetry',
      },
    ],
    conceptSummary: [
      'A planet farther from its star has both a longer orbital circumference to travel and a weaker gravitational pull, reducing its orbital speed (v = √(GM/r)).',
      'Because distance grows while speed drops, orbital period grows steeply with semi-major axis (Kepler’s Third Law: T² ∝ a³).',
      'Always distinguish the simulator’s compressed outer-planet scale (e.g., Jupiter ~2.57 AU_sim) from real astronomical distances (Jupiter 5.20 AU, ~11.86 years).',
    ],
    scientificCaveat:
      'This simulator compresses outer-planet distances (e.g., Neptune at ~5.62 AU_sim instead of 30.1 AU) so all worlds fit comfortably on screen. Simulator period readouts reflect those compressed model distances, whereas real reference periods are listed separately.',
    completionTakeaway:
      'Outer planets take longer to orbit both because they travel farther and because weaker gravity yields slower orbital speeds.',
  },
  {
    id: 'mission-03',
    number: '03',
    title: 'Orbital Deflection',
    topic: 'Velocity Vectors (Δv) & Conic Orbits',
    estimatedTime: '5–7 min',
    requiredPreset: 'solar',
    requiredPresetLabel: 'Solar System (Tata Surya)',
    shortDescription:
      'Apply directional velocity impulses using the Force (Δv) tool and observe how speed and direction reshape an orbit.',
    learningObjective:
      'Select a celestial body, apply a small Δv impulse with the existing Force tool, and compare its resulting trajectory and speed against its original orbit.',
    scientificQuestion:
      "How can a change in velocity affect an object's orbit?",
    hypothesisPrompt:
      'If you push a planet forward along its orbit vs. sideways toward the Sun, how will the shape of its path respond?',
    steps: [
      {
        id: 'm3-s1',
        title: 'Select a Target & Observe Its Original Motion',
        instruction:
          'Select a planet (such as Earth or Mars) and turn on Motion Trails (Jalur Trail) so you can clearly see its original circular path.',
        controlHintDesktop: 'Click Earth/Mars → View (Tampilan) → Jalur Trail: ON',
        controlHintMobile: 'Tap planet → Menu → Visualisasi & Grafik → Jejak Orbit: Aktif',
        whatToObserve:
          'Record the planet’s baseline orbital speed and distance before applying any impulse.',
        conceptNote:
          'Orbital velocity is a vector: it has both speed (magnitude) and direction.',
        confirmationLabel: 'I observed the baseline orbit',
      },
      {
        id: 'm3-s2',
        title: 'Apply a Velocity Impulse (Δv)',
        instruction:
          'Activate the Force tool (Dorong), choose Low or Medium power, click the planet, and drag outward to apply a small Δv vector.',
        controlHintDesktop: 'Bottom Dock → Dorong → choose Low/Med → click & drag from planet',
        controlHintMobile: 'Alat Aksi → Dorong → choose power → drag vector from planet',
        whatToObserve:
          'After releasing, check the "Hasil Aksi" speed change and watch the new trail diverge from the original path.',
        conceptNote:
          'Changing velocity immediately alters the orbit’s energy and angular momentum—stretching a circle into an ellipse or even an escape path if velocity exceeds escape speed.',
        confirmationLabel: 'I applied a Δv impulse and observed the new orbit',
      },
      {
        id: 'm3-s3',
        title: 'Compare Resulting Motion Over Time',
        instruction:
          'Let the perturbed planet travel through half an orbit (raise Time Scale to 5×–20× if needed) and observe whether it speeds up closer to the Sun and slows down farther away.',
        controlHintDesktop: 'Top Bar → Kecepatan Waktu slider → compare trail shape',
        controlHintMobile: 'Menu → Kontrol Simulasi → Kecepatan Simulasi',
        whatToObserve:
          'Notice how both the direction and magnitude of your Δv determined the new orbital shape.',
        conceptNote:
          'In orbital mechanics, the exact outcome of a Δv burn depends on both where the object is along its orbit and which direction the impulse points.',
        confirmationLabel: 'I compared the perturbed trajectory with the original',
      },
    ],
    conceptSummary: [
      'Velocity is a vector quantity possessing both magnitude (speed) and direction.',
      'Applying a Δv impulse reshapes the orbital path immediately—changing orbital eccentricity, aphelion/perihelion distances, or even unbinding the orbit.',
      'The resulting trajectory depends on both the object’s position when pushed and the direction/strength of the velocity change.',
    ],
    scientificCaveat:
      'Dorong (Δv) is a virtual interactive impulse tool for experimentation (not a real spacecraft propulsion simulation), and no predictive orbit solver is shown prior to release in this phase.',
    completionTakeaway:
      'A change in velocity vector (Δv) transforms orbital geometry depending on impulse direction, magnitude, and orbital position.',
  },
  {
    id: 'mission-04',
    number: '04',
    title: 'Cosmic Collision Lab',
    topic: 'Momentum Conservation & Impact Modes',
    estimatedTime: '5–8 min',
    requiredPreset: 'earth-mars-collision',
    requiredPresetLabel: 'Earth vs Mars Collision',
    shortDescription:
      'Compare inelastic merging and elastic bouncing using the Earth–Mars collision scenario.',
    learningObjective:
      'Run the Earth–Mars collision in Merge mode and Bounce mode, then compare mass, velocity, and kinetic energy behavior.',
    scientificQuestion:
      'What can happen when two celestial bodies collide?',
    hypothesisPrompt:
      'If two planets collide, what determines whether they coalesce into one larger body or rebound onto separate paths?',
    steps: [
      {
        id: 'm4-s1',
        title: 'Run Collision in Merge Mode (Gabung)',
        instruction:
          'Load the Earth vs Mars Collision preset, verify Collision Mode is Merge (default), and watch Mars intercept Earth.',
        controlHintDesktop: 'Top Bar → Skenario → Tabrakan Bumi vs Mars · Watch impact',
        controlHintMobile: 'Menu → Skenario → Tabrakan Bumi vs Mars · Watch impact',
        whatToObserve:
          'Mars merges into Earth, producing a single hotter, more massive body whose new velocity reflects combined momentum.',
        conceptNote:
          'In an inelastic merge, total linear momentum (m₁v₁ + m₂v₂) is conserved while part of the relative kinetic energy converts into heat and deformation.',
        confirmationLabel: 'I observed the Merge collision outcome',
      },
      {
        id: 'm4-s2',
        title: 'Reset Scenario & Switch to Bounce Mode (Mental)',
        instruction:
          'Use the Reset button below (with confirmation), then activate Collide (Tabrak) -> choose Mental (Bounce) BEFORE the impact happens!',
        controlHintDesktop: 'Use Lab Reset button -> Bottom Dock → Tabrak → select Mental (Bounce)',
        controlHintMobile: 'Use Lab Reset button -> Alat Aksi → Tabrak → Mental',
        whatToObserve:
          'Both Earth and Mars remain separate bodies after impact, deflecting onto altered orbits with surface heating/scarring.',
        conceptNote:
          'In a bouncing collision, momentum is still conserved while a fraction of kinetic energy stays as separating motion (restitution) rather than full coalescence.',
        confirmationLabel: 'I tested Bounce mode and compared both outcomes',
      },
    ],
    conceptSummary: [
      'Linear momentum (p = mv) is conserved in both merging and bouncing two-body collisions.',
      'Impact kinetic energy transfers into thermal heating, surface scarring, and structural stress (or separating rebound velocity in bounce mode).',
      'Merging combines both bodies into one remnant with summed mass, whereas bouncing scatters both bodies onto perturbed orbits.',
    ],
    scientificCaveat:
      'Displayed collision kinetic energy (J) is a simulation estimate based on model masses/speeds, while HP, crack percentage, and bounce restitution (e = 0.8) are simplified visual damage models rather than full hydrodynamic planetary impact physics.',
    completionTakeaway:
      'Planetary collisions conserve momentum while converting kinetic energy into heat, deformation, coalescence, or orbital scattering.',
  },
  {
    id: 'mission-05',
    number: '05',
    title: 'Exoplanet Discovery',
    topic: 'Compact Exoplanet Systems (TRAPPIST-1)',
    estimatedTime: '5–7 min',
    requiredPreset: 'trappist-1',
    requiredPresetLabel: 'TRAPPIST-1 (7 Worlds)',
    shortDescription:
      'Explore seven rocky exoplanets tightly orbiting an ultra-cool red dwarf star and inspect their simulated properties.',
    learningObjective:
      'Inspect multiple TRAPPIST-1 planets, compare their orbital distances and temperatures, and understand why distance alone does not define habitability.',
    scientificQuestion:
      'How can several planets orbit very close to a small star?',
    hypothesisPrompt:
      'All 7 TRAPPIST-1 planets orbit much closer than Mercury is to our Sun. Why aren’t all 7 scorched into molten rock?',
    steps: [
      {
        id: 'm5-s1',
        title: 'Compare Star & Inner Worlds (b, c, d)',
        instruction:
          'Load TRAPPIST-1, click the host star TRAPPIST-1 and then inner planet b or c, and record at least one reading in your mission log.',
        controlHintDesktop: 'Click TRAPPIST-1 star & planet b/c in 3D (or Search "TRAPPIST")',
        controlHintMobile: 'Tap star or planet b/c in 3D → inspect telemetry sheet',
        whatToObserve:
          'TRAPPIST-1 is only ~0.09 M☉ (~2,566 K) — far cooler and dimmer than our Sun (~5,778 K). Planets orbit at just 0.011–0.022 AU with periods of only a few Earth days.',
        conceptNote:
          'An exoplanet is a planet orbiting a star outside our Solar System. Because ultra-cool M-dwarf stars emit far less energy, temperate zones sit dramatically closer to the star.',
        confirmationLabel: 'I inspected the red dwarf and inner exoplanets',
      },
      {
        id: 'm5-s2',
        title: 'Compare Outer Worlds (e, f, g, h)',
        instruction:
          'Select TRAPPIST-1e, f, or h, compare their simulated equilibrium/surface temperatures and orbital speeds, and capture readings for comparison.',
        controlHintDesktop: 'Click TRAPPIST-1e / 1f / 1h → compare Overview & Orbit tabs',
        controlHintMobile: 'Tap TRAPPIST-1e / 1f / 1h → Capture Reading below',
        whatToObserve:
          'Moving just hundredths of an AU outward shifts simulated equilibrium temperature from hot inner worlds toward temperate or frozen outer worlds.',
        conceptNote:
          'Habitability depends on far more than orbital distance: stellar luminosity, planetary atmosphere/greenhouse warming, albedo, mass, and tidal effects all matter.',
        confirmationLabel: 'I compared multiple TRAPPIST-1 worlds',
      },
    ],
    conceptSummary: [
      'Exoplanets are planets orbiting stars beyond our Solar System; compact M-dwarf systems can pack multiple rocky worlds within a fraction of Mercury’s orbit.',
      'Low-mass red dwarfs are much cooler and dimmer than the Sun, allowing close-in planets to avoid extreme stellar flux.',
      'Orbital distance alone cannot determine habitability—stellar energy output, albedo, atmospheric pressure, greenhouse gases, and planetary mass all play critical roles.',
    ],
    scientificCaveat:
      'Temperature and water-state readouts in the simulator use simplified radiative equilibrium plus static greenhouse assumptions. They are educational model estimates and do NOT represent definitive proof of real exoplanet habitability.',
    completionTakeaway:
      'Compact red-dwarf systems compress temperate orbits inward, yet habitability depends on star luminosity and planetary atmosphere as well as distance.',
  },
  {
    id: 'mission-06',
    number: '06',
    title: 'Binary Star System',
    topic: 'Circumbinary Orbits (Kepler-16)',
    estimatedTime: '4–6 min',
    requiredPreset: 'kepler-16',
    requiredPresetLabel: 'Binary Star Kepler-16',
    shortDescription:
      'Observe two stars orbiting a shared center of mass with circumbinary planets circling both suns.',
    learningObjective:
      'Identify both binary stars in Kepler-16, inspect their mutual motion, and compare circumbinary orbits with our single-star Solar System.',
    scientificQuestion:
      'Can a planet orbit two stars?',
    hypothesisPrompt:
      'In a two-star system, does the larger star sit perfectly motionless at the center, or do both stars move?',
    steps: [
      {
        id: 'm6-s1',
        title: 'Identify Both Stars & Their Shared Motion',
        instruction:
          'Load the Kepler-16 preset and zoom toward the central pair. Click Kepler-16A (~0.69 M☉) and Kepler-16B (~0.20 M☉) to inspect both.',
        controlHintDesktop: 'Zoom to center → click Kepler-16A and Kepler-16B',
        controlHintMobile: 'Pinch-zoom to center → tap Kepler-16A and Kepler-16B',
        whatToObserve:
          'Neither star sits fixed at (0,0); both stars revolve around their shared barycenter (center of mass), with the lighter star (16B) tracing the wider circle.',
        conceptNote:
          'In a binary star system, both stars mutually gravitate and orbit their common barycenter according to their mass ratio.',
        confirmationLabel: 'I identified both binary stars and their mutual orbit',
      },
      {
        id: 'm6-s2',
        title: 'Observe the Circumbinary Planet (Kepler-16 b)',
        instruction:
          'Zoom slightly outward to inspect Kepler-16 b (and the outer simulated world) circling around BOTH stars, and compare its stability to our single-star Solar System.',
        controlHintDesktop: 'Zoom out slightly → click Kepler-16 b → observe orbit & speed',
        controlHintMobile: 'Zoom out → tap Kepler-16 b → inspect telemetry',
        whatToObserve:
          'At sufficiently wide distances outside the binary pair, the combined pull of both stars acts roughly like one central mass, enabling stable circumbinary orbits.',
        conceptNote:
          'Planets orbiting outside a close binary pair are called circumbinary (P-type) planets. Too close to the stars, shifting dual gravity makes orbits unstable; far enough out, stable orbits survive.',
        confirmationLabel: 'I compared circumbinary motion with the Solar System',
      },
    ],
    conceptSummary: [
      'In a binary star system, two stars orbit a shared center of mass (barycenter) rather than one star sitting rigidly fixed.',
      'A circumbinary planet orbits outside both stars simultaneously, experiencing the combined gravitational field of the pair.',
      'Dynamics near two moving stars are far more complex than in single-star systems: close regions can destabilize, and stellar irradiance varies as the two stars move.',
    ],
    scientificCaveat:
      'Kepler-16A, Kepler-16B, and Kepler-16 b follow real discovered parameters (~0.69 M☉, ~0.20 M☉, ~0.70 AU), while the second outer ice world ("Kepler-16 Sirkum-II") is an illustrative companion included in the simulation preset.',
    completionTakeaway:
      'Planets can stably orbit two stars as circumbinary worlds if they orbit far enough outside the binary pair’s mutual dance.',
  },
] as const;
