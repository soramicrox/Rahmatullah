# Empire of Crowns — Rebuild Foundation

This folder is the new third-person game foundation. It is intentionally isolated from the legacy game implementation while the migration is in progress.

## Direction

- Single-player, third-person medieval fantasy action-defense.
- The player is a castle guard and archer, not a ruler or city-builder.
- The kingdom, NPC population, economy, rulers, diplomacy, and wars evolve autonomously.
- Babylon.js remains the rendering/runtime foundation.
- Character assets must be real rigged 3D models with skeletal animation, imported as GLB.
- The world simulation advances slowly and persists through save data.

## Migration boundaries

The current project contains two legacy game paths:
- `CrusaderEngine.ts`: Babylon.js WebGL, but its gameplay model is a strategy/skirmish simulation built largely from procedural primitives.
- `IsoCrusaderEngine.ts` and `IsoSpriteAtlas.ts`: Canvas 2D isometric strategy simulation.

Neither legacy engine is the target gameplay architecture. They remain untouched during the initial migration so the existing portfolio launch does not break before the replacement is ready.

## Initial vertical slice

1. Import one rigged guard GLB and its animation groups.
2. Verify idle, walk, run, jump, bow aim, and bow release clips.
3. Add a third-person movement controller and camera.
4. Build one small, explorable castle courtyard/wall section.
5. Add bow projectile combat only after the character pipeline is validated.

## Asset status

The repository currently has no `.glb`, `.gltf`, `.fbx`, or `.blend` character/model files. Do not fake a rigged character with primitive meshes. Place the first validated character asset under:

`public/assets/empire-of-crowns/characters/guard/`

The loader accepts a runtime URL so the asset can be added without coupling the engine to a specific hosting path.

## Rules

- Do not modify portfolio components or unrelated pages.
- Do not delete legacy files or image assets during this foundation stage.
- Reuse heraldry, banners, icons, and UI artwork only where they fit the new game.
- Keep legacy 2D strategy content out of the new third-person gameplay runtime.
- Build and validate each vertical-slice stage before expanding simulation scope.
