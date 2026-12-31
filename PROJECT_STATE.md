# Project State

## Direction

Empire of Crowns is a third-person medieval fantasy castle defense game. The player is an ordinary castle guard. The kingdom's calendar, economy, construction, and residents progress without player control.

## Current development

- Branch: empire-of-crowns-rebuild
- Draft PR: #3, not merged.
- Babylon.js scene launches from the Projects page.
- Player movement, running, jumping, ranged combat, waves, weapon upgrades, kill rewards, player damage, and respawn are implemented.
- Courtyard set dressing includes barracks, a workshop and market counter, a well, and a kitchen garden.
- Three rigged residents (guard, farmer, quartermaster) move between work points and use available animation clips according to daily schedules.
- Kingdom food, treasury, population, defense, castle tier, calendar, and seasons progress autonomously and persist in local storage.
- A visible longbow or crossbow prop follows the player's selected weapon.

## Active files and asset

- EmpireDefenseEngine.ts owns the Babylon scene, combat, castle, and resident NPC updates.
- EmpireGameModal.tsx owns the game HUD and controls.
- GuardController.ts owns third-person movement.
- GuardModelLoader.ts imports the GLB and animation groups.
- KingdomSimulation.ts owns calendar and autonomous economy.
- Runtime still loads public/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb.

## Known limits and validation

- Browser runtime validation is still required; the latest Vercel status has reported failure and no GitHub Actions workflow ran.
- NPCs reuse the guard GLB and lack occupation-specific outfits, persistent identities, and social behavior.
- The enemy remains a cinder-wraith blockout.
- Bow props are visible, but the guard asset has no dedicated draw, aim, release, or recovery animations.
- EmpireGuard_Enhanced.blend and EmpireGuard_Enhanced.glb were created locally in the Codex workspace; they are not committed to this repository yet.
