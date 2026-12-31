# Empire of Crowns — Guard Defense Rebuild

This folder contains the active third-person game slice. The Projects page launches this game directly; the former Crusader strategy engines, game UI modules, and dedicated unit/terrain assets have been removed from this branch.

## Player role and direction

- The player is a castle guard, not a ruler, city builder, or RTS commander.
- Babylon.js provides the 3D scene and runtime.
- The kingdom calendar and resources advance autonomously while the player patrols and defends.
- The first arena is a compact courtyard, wall walk, gate, and ramp.
- Future character and environment assets should use game-ready models and skeletal animation.

## Current playable slice

- Third-person WASD movement, Shift to run, and Space to jump.
- A rigged GLB guard with idle, walk, run, and jump animation clips.
- Longbow and crossbow selection, projectile hits, cinder-wraith waves, and coin rewards.
- Weapon upgrades and optional castle repairs bought with the guard's reward coins.
- Kingdom time advances through days, months, years, and seasons. Food, treasury, population, defense, and castle tier change without player construction controls.
- A barracks, quartermaster workshop, market counter, well, and kitchen garden establish the first working courtyard.
- Three rigged residents (guard, farmer, and quartermaster) move between job locations and return home outside working hours.
- Nearby enemies can injure the player; death returns the guard to the inner yard.
- Longbow and crossbow props appear beside the player and follow weapon selection.
- Guard coins and kingdom state persist in browser local storage.

## Character asset

The runtime still loads the original guard model stored at:

`public/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb`

It contains a skinned mesh, a 25-joint skeleton, and 24 animation groups. The available clips include `idle`, `walk`, `run`, and `jump_air`; bow-specific animation clips are not included in this asset.

The GLB loader dependency is `@babylonjs/loaders`, matching the repository's Babylon.js 9.40 line.

## Controls

- WASD or arrow keys: move
- Shift: run
- Space: jump
- Drag the scene: rotate the view
- Click the scene or use its crosshair: fire
- Escape or the close button: leave the game

## Next development steps

1. Improve wall collision and locomotion across castle surfaces.
2. Add bow-specific aim and release animations and a visible weapon model.
3. Replace the wraith blockout with rigged enemy assets.
4. Add patrol NPCs, schedule/occupation behavior, and more siege encounter types.
5. Expand autonomous kingdom persistence and add more visible long-term castle changes.
