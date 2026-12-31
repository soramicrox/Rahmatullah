# Project State

## Direction

Empire of Crowns is a third-person medieval fantasy castle defense game. The player is an ordinary castle guard. Kingdom time, economy, construction, and residents progress without player control.

## Current development

- Branch: empire-of-crowns-rebuild
- Draft PR: #3, not merged.
- Babylon.js game launches from the portfolio Projects page.
- Player movement, running, jumping, courtyard and wall traversal, ranged combat, waves, weapon upgrades, kill rewards, player damage, and respawn are implemented.
- Longbow and crossbow props switch with the selected weapon.
- Touch devices get a virtual movement stick, jump/fire/talk buttons, a compact HUD, lower render resolution, and fewer resident models.
- The courtyard contains barracks, a workshop/market, a well, and a kitchen garden; ground movement is blocked by these props.
- Three rigged residents (guard, farmer, quartermaster) move between job locations and use available animations on a daily schedule. Press F near one to speak.
- Kingdom food, treasury, population, defense, castle tier, calendar, and seasons progress autonomously and persist in local storage.

## Active files and asset

- EmpireDefenseEngine.ts owns the Babylon scene, combat, castle, and resident NPC updates.
- EmpireGameModal.tsx owns the game HUD and controls.
- GuardController.ts owns movement, ramp height following, and collision callbacks.
- GuardModelLoader.ts imports the GLB and animation groups.
- KingdomSimulation.ts owns the calendar and autonomous economy.
- Runtime still loads public/assets/empire-of-crowns/characters/guard/EmpireGuard_Base.glb.

## Known limits and validation

- Vercel production build status passes with the mobile control changes. Touch play has not yet been verified on a physical phone.
- NPCs reuse the guard GLB and lack occupation-specific outfits, persistent identities, and social behavior.
- Enemies remain a cinder-wraith blockout.
- Bow props are visible, but the asset lacks draw, aim, release, and arrow recovery animations.
- EmpireGuard_Enhanced.blend and EmpireGuard_Enhanced.glb exist locally in the Codex workspace and are not committed to this repository.
