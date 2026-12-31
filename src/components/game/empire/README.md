# Empire of Crowns — Guard Defense

## Player role

The player is an ordinary castle guard, not a king or city builder. Babylon.js runs the browser game; the kingdom simulation continues autonomously.

## Current playable slice

- Third-person WASD movement, Shift running, Space jumping, and an orbit camera.
- A rigged GLB guard with idle, walk, run, and jump animations.
- Visible longbow and crossbow props, weapon selection, ranged projectiles, enemy waves, kill rewards, upgrades, player damage, and respawn.
- A working castle yard with a barracks, workshop and market counter, well, and kitchen garden.
- Three rigged residents (guard, farmer, quartermaster) move between job locations and use available animations on daily schedules.
- Food, treasury, population, castle defense, castle tiers, days, months, years, and seasons progress autonomously.
- Player and kingdom progress persist in browser local storage.

## Character asset

The branch currently loads public/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb. It has a 25-joint skeleton and 24 animation clips. The new local enhanced export is not yet included in the repository.

## Controls

- WASD or arrow keys: move
- Shift: run
- Space: jump
- Drag: orbit camera
- Click: fire
- Escape: close the game

## Remaining work

1. Validate the browser build and play through NPC routines, combat, respawn, seasons, and castle expansion.
2. Add dedicated bow animations and a rigged enemy model.
3. Give NPCs unique outfits, persistent identities, and richer schedules.
4. Improve castle collision and expand village/world systems.
5. Commit and integrate EmpireGuard_Enhanced.glb from the local workspace.
