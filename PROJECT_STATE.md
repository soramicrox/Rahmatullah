# Project State

## Direction

Empire of Crowns is a third-person medieval fantasy defense game. The player is a castle guard, not a ruler or builder. Kingdom time, resources, and castle growth progress autonomously.

## Current branch

- Development: `empire-of-crowns-rebuild`
- Draft PR: [#3](https://github.com/soramicrox/Rahmatullah/pull/3)
- PR is not merged. `main` remains unchanged.

## Current slice

- Projects launches the Babylon.js game through a dynamic import.
- The guard can walk, run, jump, orbit the camera, and fire a longbow or crossbow.
- Cinder-wraith waves, projectile hits, kill coins, weapon upgrades, castle defense, and repair purchases are implemented.
- Kingdom days, months, resources, population, defense, and castle tier advance independently and persist locally.
- The castle adds visible structures when autonomous growth increases its tier.
- The yard now has a barracks, quartermaster workshop, market counter, well, and kitchen garden.
- Three rigged residents (castle guard, farmer, and quartermaster) follow day/night work schedules and move between job locations.
- Calendar seasons are derived from the autonomous month progression.
- The player can be struck by nearby enemies and respawns in the inner yard; a visible longbow or crossbow prop follows weapon selection.

## Main modules and asset

- `src/components/game/EmpireGameModal.tsx`: fullscreen HUD and armory.
- `src/components/game/empire/EmpireDefenseEngine.ts`: Babylon.js scene, castle, waves, projectiles, and player progression.
- `src/components/game/empire/character/GuardController.ts`: third-person keyboard movement and surface height.
- `src/components/game/empire/character/GuardModelLoader.ts`: GLB loader and animation groups.
- `src/components/game/empire/simulation/KingdomSimulation.ts`: autonomous calendar and kingdom state.
- `public/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb`: 25-joint guard with 24 animation groups. The slice uses idle, walk, run, and jump clips; bow-specific clips are absent.

## Known limits

- This slice has not been built or runtime-tested in this session.
- Enemies remain a gameplay blockout; replace them with rigged enemy assets.
- NPCs currently reuse the guard GLB and do not have occupation-specific clothing, unique identities, or persistence.
- The locally enhanced guard export is not yet in the repository; the game still loads `EmpireGuard_Base.glb`.
- Add a visible bow/crossbow and bow-specific aim and release animations.
- Review movement and wall collision in runtime before expanding the castle.

The old Crusader game runtime and its gameplay assets were removed from this development branch. Portfolio preview and home portrait images remain.
