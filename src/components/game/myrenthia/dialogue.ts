import type {ActiveLandmark, Season, ThreatType, TimePeriod} from './types';

export type BanterContext = 'dawn' | 'dusk' | 'peace' | 'warning' | 'invasion' | 'victory';

export interface BanterLine {
  speaker: string;
  text: string;
}

const BANTER_BANK: Record<BanterContext, BanterLine[]> = {
  dawn: [
    {speaker: 'Watch Captain', text: 'First light on the ramparts. Fresh shift, sharp eyes.'},
    {speaker: 'Blacksmith', text: 'Coals are hot early today — bring loose blades before noon.'},
    {speaker: 'Innkeeper', text: 'Travelers say the valley road was quiet all night.'},
  ],
  dusk: [
    {speaker: 'Guard', text: 'Lanterns lit on the south gate. Long shadows past the moat.'},
    {speaker: 'Merchant', text: 'Closing the shutters soon — timber prices hold steady.'},
    {speaker: 'Townswoman', text: 'Bring the children near the square before curfew.'},
  ],
  peace: [
    {speaker: 'Blacksmith', text: 'Hear that? A clean bolt flies twice as true with tempered tips.'},
    {speaker: 'Merchant', text: 'Autumn grain fills the granary faster than you think.'},
    {speaker: 'Guard', text: 'Two towers standing tall, and the Lord wants a wider wall yet.'},
    {speaker: 'Townswoman', text: 'The fountain shines brighter every season we hold the gate.'},
    {speaker: 'Steward', text: 'Rival scouts ride closer whenever our treasury swells.'},
  ],
  warning: [
    {speaker: 'Watch Captain', text: 'Horn sounded! To the south battlements, every bowman!'},
    {speaker: 'Guard', text: 'Movement past the ridge — check your quiver and brace the arch!'},
  ],
  invasion: [
    {speaker: 'Watch Captain', text: 'Enemy banners on the approach road! Hold the gate for Myrenthia!'},
    {speaker: 'Blacksmith', text: 'Steel and flame ready — send them back across the moat!'},
  ],
  victory: [
    {speaker: 'Guard', text: 'Clean volley! The south gate stands unbroken.'},
    {speaker: 'Townswoman', text: 'Cheers from the square — Myrenthia endures another season!'},
    {speaker: 'Blacksmith', text: 'Good work up there. Come by the forge if the oak took a beating.'},
  ],
};

const lastBanterIndex: Partial<Record<BanterContext, number>> = {};

export function pickAmbientBanter(ctx: BanterContext): BanterLine {
  const pool = BANTER_BANK[ctx];
  if (pool.length === 1) return pool[0];
  const prev = lastBanterIndex[ctx] ?? -1;
  let idx = Math.floor(Math.random() * pool.length);
  if (idx === prev) idx = (idx + 1) % pool.length;
  lastBanterIndex[ctx] = idx;
  return pool[idx];
}

export function getNpcSpeakerName(landmark: Exclude<ActiveLandmark, 'none'>): string {
  switch (landmark) {
    case 'blacksmith':
      return 'Blacksmith';
    case 'tavern':
      return 'Bartender';
    case 'inn':
      return 'Innkeeper';
    case 'hospital':
      return 'Royal Physician';
    case 'market':
      return 'Merchant';
    case 'keep':
      return 'Castle Steward';
    case 'home':
      return 'Guard House';
    case 'noticeboard':
      return 'Noticeboard';
    case 'guard':
      return 'Watch Guard';
  }
}

export function getNpcDialogueLines(
  landmark: Exclude<ActiveLandmark, 'none'>,
  info: {
    castleTier: number;
    timePeriod: TimePeriod;
    season: Season;
    gateRatio: number;
    threatType: ThreatType;
    nextMonsterDays: number;
  },
): string[] {
  const lowGate = info.gateRatio < 0.65;
  switch (landmark) {
    case 'blacksmith':
      return [
        lowGate
          ? 'South gate oak is splintered. Let me patch it before the next horn sounds.'
          : `Finest iron in a Tier ${info.castleTier} keep. Want heavier bolts or a bigger quiver?`,
      ];
    case 'tavern':
      return [
        info.timePeriod === 'Night' || info.timePeriod === 'Dusk'
          ? 'Pull up a stool, watchman. Warm ale chases off the rampart chill.'
          : 'Word around the taproom is scouts stir past the hills. Eat hearty!',
        'One hot mug and supper passes an hour and restores +15 HP.',
      ];
    case 'inn':
      return [
        'Clean linen and a locked door. Rest till dawn and let the realm grow.',
        'Staying the night saves your chronicle and restores +35 HP.',
      ];
    case 'hospital':
      return [
        'Hold still — arrows leave jagged marks. Full draughts ready when you need them.',
      ];
    case 'market':
      return [
        `Fresh ${info.season} harvest just rolled in. Stock tonics and fortress stone while it lasts.`,
      ];
    case 'keep':
      return [
        info.castleTier >= 5
          ? 'Look out over the wards — the realm thrives, though rival crowns grow bolder.'
          : 'Keep the treasury full and the granary stocked, and the walls will rise wider.',
      ];
    case 'home':
      return [
        'Your bunk is quiet tonight. Save your ledger or sleep into the next dawn.',
      ];
    case 'noticeboard':
      return [
        'Town festivals light the square on scheduled dates — check the calendar.',
      ];
    case 'guard':
      if (info.threatType !== 'none') {
        return [
          'Horn already sounded! Take the wall post when you are ready.',
          'We have your flanks — check your gear before stepping onto the rampart.',
        ];
      }
      if (lowGate) {
        return [
          'Gate hinges creak from the last raid. Swing by the blacksmith for oak repairs.',
          'Need directions? I can mark the Forge or Lord’s Keep on your compass.',
        ];
      }
      return [
        info.nextMonsterDays <= 5
          ? `Quiet on the moat… too quiet. Expect a raid within ${Math.max(1, info.nextMonsterDays)} day(s).`
          : 'All quiet along the south arch, captain. Keep your bow strung and watch the ridge.',
        'Need directions? I can guide you straight to the Forge or the Keep.',
      ];
  }
}

export function getNpcDialogueLine(
  landmark: Exclude<ActiveLandmark, 'none'>,
  info: {
    castleTier: number;
    timePeriod: TimePeriod;
    season: Season;
    gateRatio: number;
    threatType: ThreatType;
    nextMonsterDays: number;
  },
): string {
  return getNpcDialogueLines(landmark, info)[0] ?? '';
}
