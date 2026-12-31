# Empire of Crowns — Guard Defense

## Player role

The player is an ordinary castle guard, not a king or city builder. Babylon.js runs the browser game while the kingdom simulates itself.

## Current game slice

- Third-person WASD movement, Shift running, Space jumping, and an orbit camera.
- Movement stays inside the courtyard, can traverse the ramp and wall walk, and is blocked by the main yard buildings and props.
- Touch devices use a virtual joystick, jump, fire, and talk buttons. Mobile rendering uses reduced resolution and fewer resident models.
- A rigged GLB guard with idle, walk, run, and jump animations.
- Visible longbow/crossbow props, weapon selection, ranged projectiles, enemy waves, kill rewards, weapon upgrades, player damage, and inner-yard respawn.
- A working courtyard with barracks, workshop and market counter, well, and kitchen garden.
- Three rigged residents (guard, farmer, quartermaster) follow daily work routes and use available animations. Press F near one for a short conversation.
- Food, treasury, population, castle defense, castle tiers, days, months, years, and seasons advance autonomously.
- Player and kingdom progress persist in browser local storage.

## Character asset

The branch loads public/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb. It has a 25-joint skeleton and 24 animation clips. The enhanced local export is not yet included in the repository.

## Controls

- WASD or arrow keys: move
- Mobile: virtual joystick to move, drag open screen to aim, tap Jump/Fire/Talk
- Shift: run
- Space: jump
- F: speak with a nearby resident
- Drag: orbit camera
- Click: fire
- Escape: close the game

## Remaining work

1. Verify movement, NPC routines, combat, respawn, seasons, and castle growth in browser play.
2. Add dedicated bow animations and rigged enemy models.
3. Give NPCs unique outfits, persistent identities, and richer social routines.
4. Expand village, politics, and long-term world history.
5. Commit and integrate EmpireGuard_Enhanced.glb from the local workspace.
