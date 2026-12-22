import type { BugKind } from './types';

/**
 * BOSS MOVE-SETS
 * --------------
 * Every boss owns a signature kit of special moves. A boss is no longer "a big bug with more HP":
 * each one telegraphs attacks, breaks the player's current strategy and can be answered with the
 * tools of its own stage.
 *
 * Counter-play cheat-sheet
 *  charge  – red lane telegraph, smashes traps in its path, then is EXHAUSTED (takes +50% damage)
 *  slam    – red circle telegraph, wears + jams nearby traps
 *  leap    – lands on a marked spot (slam on landing) then is dizzy (takes +50% damage)
 *  gust    – wind shoves every weapon hit sideways (cursor ring shows the real impact point)
 *  screech – weapons go silent for a few seconds: traps + dome carry the fight
 *  web     – webs a cake (drains it, stops healing): TAP THE WEB to cut it free
 *  snatch  – yanks a trap off its pad and flings it onto another free pad (dazed)
 *  cloud   – lingering cloud jams traps inside: TAP the cloud to blow it away
 *  spit    – bolts flying at the cakes: TAP them in mid-air (or pop the Glass Dome)
 *  lob     – bombs aimed at your traps: TAP them in mid-air
 *  summon  – calls a squad of minions
 *  shield  – boss gets a shell: crack it to stun the boss (+50% damage)
 *  burrow  – goes underground (untargetable), pops up under the cakes, then is dizzy
 *  blink   – teleports next to a cake (marker shown first)
 *  rally   – hastes every bug nearby
 */
export type BossMoveId =
  | 'charge'
  | 'slam'
  | 'leap'
  | 'gust'
  | 'screech'
  | 'web'
  | 'snatch'
  | 'cloud'
  | 'spit'
  | 'lob'
  | 'summon'
  | 'shield'
  | 'burrow'
  | 'blink'
  | 'rally';

export interface BossMoveSpec {
  id: BossMoveId;
  /** floating call-out shouted when the boss starts the move */
  shout: string;
  /** colour of the telegraph / effect */
  color: string;
  /** minion kind for 'summon' (defaults to the boss' own mini) */
  minion?: BugKind;
}

export interface BossKit {
  /** one-line personality shown on the boss HUD */
  style: string;
  /** how the player is expected to answer it */
  tip: string;
  moves: BossMoveSpec[];
}

const m = (id: BossMoveId, shout: string, color: string, minion?: BugKind): BossMoveSpec => ({ id, shout, color, minion });

/** Keyed by the boss' creature (every stage owns a unique one). */
export const BOSS_KITS: Record<string, BossKit> = {
  worm: {
    style: 'Burrows under the table, then belly-flops!',
    tip: 'Hit it when it pops up dizzy.',
    moves: [m('burrow', 'WIGGLE DIVE!', '#B45309'), m('slam', 'BELLY FLOP!', '#F472B6')],
  },
  snail: {
    style: 'Hides in a hard shell and calls the platoon.',
    tip: 'Crack the shell to stun him.',
    moves: [m('shield', 'SHELL UP!', '#38BDF8'), m('summon', 'PLATOON!', '#A3E635')],
  },
  silverfish: {
    style: 'Teleports around like a fancy ghost.',
    tip: 'Watch the marker - he appears next to a cake.',
    moves: [m('blink', 'DARTING!', '#E5E7EB'), m('summon', 'MY MINIONS!', '#CBD5E1')],
  },
  scorpion: {
    style: 'Charges in and fires stinger bolts.',
    tip: 'Tap the bolts. Punish him after the charge.',
    moves: [m('charge', 'CLAW RUSH!', '#F97316'), m('spit', 'STINGERS!', '#FB923C')],
  },
  centipede: {
    style: 'Barrels through, snatching traps with pincers.',
    tip: 'Keep a free pad. Punish the charge.',
    moves: [m('charge', 'LEG DAY!', '#F97316'), m('snatch', 'PINCER GRAB!', '#FACC15')],
  },
  crab: {
    style: 'Smashes the table and rips traps off it.',
    tip: 'Stay out of the red circle.',
    moves: [m('slam', 'CLAW SMASH!', '#FB7185'), m('snatch', 'SNIP SNAP!', '#FACC15')],
  },
  firefly: {
    style: 'Blinds the traps with flashes, calls his swarm.',
    tip: 'Tap the flash cloud to clear it.',
    moves: [m('cloud', 'FLASHBANG!', '#FDE047'), m('summon', 'GLOW SQUAD!', '#FEF08A')],
  },
  mantis: {
    style: 'Pounces on the cakes with a sword dive.',
    tip: 'Hit him while he is dizzy after landing.',
    moves: [m('leap', 'SHADOW POUNCE!', '#A3E635'), m('charge', 'BLADE DASH!', '#84CC16')],
  },
  cicada: {
    style: 'Deafening screams silence your weapons.',
    tip: 'Lean on traps while the weapons are silent.',
    moves: [m('screech', 'DECIBEL DROP!', '#C084FC'), m('rally', 'ENCORE!', '#A3E635')],
  },
  ladybug: {
    style: 'The Empress: shell, squad and a royal charge.',
    tip: 'Crack the shell, dodge the charge lane.',
    moves: [m('shield', 'ROYAL SHELL!', '#FB7185'), m('summon', 'GUARDS!', '#EF4444'), m('charge', 'ROYAL RUSH!', '#F43F5E')],
  },
  earwig: {
    style: 'Lobs exploding presents at your traps.',
    tip: 'Tap the presents before they land.',
    moves: [m('lob', 'NAUGHTY LIST!', '#EF4444'), m('snatch', 'STOLEN GIFT!', '#22C55E')],
  },
  spider: {
    style: 'Webs the cakes and flings your traps away.',
    tip: 'Tap webs to cut the cakes free.',
    moves: [m('web', 'HEX WEB!', '#F8FAFC'), m('snatch', 'SILK YANK!', '#E9D5FF'), m('summon', 'HEX BABIES!', '#C084FC')],
  },
  flea: {
    style: 'A circus acrobat who leaps onto the cakes.',
    tip: 'Dizzy after every landing - hit him!',
    moves: [m('leap', 'TRAPEZE!', '#F472B6'), m('rally', 'SHOW TIME!', '#FACC15')],
  },
  alien: {
    style: 'Teleports and fires laser bolts.',
    tip: 'Tap the bolts out of the air.',
    moves: [m('blink', 'WARP!', '#22D3EE'), m('spit', 'LASERS!', '#A5F3FC'), m('gust', 'GRAVITY PUSH!', '#818CF8')],
  },
  caterpillar: {
    style: 'Gums up the cakes with sticky goo.',
    tip: 'Tap the goo off the cakes.',
    moves: [m('web', 'GUMMY GOO!', '#F472B6'), m('summon', 'GUMMY GANG!', '#FB7185')],
  },
  pillbug: {
    style: 'Curls into a ball and rolls over everything.',
    tip: 'Break the ball, then strike.',
    moves: [m('charge', 'ROLL OUT!', '#94A3B8'), m('shield', 'CURL UP!', '#CBD5E1')],
  },
  octopus: {
    style: 'Squirts ink to jam traps, tentacles grab them.',
    tip: 'Tap the ink to wipe it away.',
    moves: [m('cloud', 'INK BLAST!', '#6D28D9'), m('snatch', 'TENTACLE TOSS!', '#A78BFA')],
  },
  dragonfly: {
    style: 'Whips up wind gusts then dive-bombs.',
    tip: 'Aim against the wind.',
    moves: [m('gust', 'WING GALE!', '#7DD3FC'), m('charge', 'DIVE BOMB!', '#38BDF8')],
  },
  cobra: {
    style: 'Spits venom and calls snake friends.',
    tip: 'Tap the venom drops.',
    moves: [m('spit', 'VENOM SPIT!', '#84CC16'), m('summon', 'SNAKE CHARM!', '#A3E635')],
  },
  rat: {
    style: 'A cheese thief with an army of rats.',
    tip: 'Kill the squad, keep pads free.',
    moves: [m('summon', 'RAT PACK!', '#A8A29E'), m('snatch', 'CHEESE THIEF!', '#FACC15'), m('charge', 'KNIGHT CHARGE!', '#E5E7EB')],
  },
  toad: {
    style: 'Hops onto the cakes, tongue-grabs traps.',
    tip: 'Hit him while he is dizzy.',
    moves: [m('leap', 'BELLY HOP!', '#65A30D'), m('snatch', 'TONGUE YANK!', '#F472B6')],
  },
  jellyfish: {
    style: 'Shock clouds shut traps down; tide pushes back.',
    tip: 'Tap the shock cloud.',
    moves: [m('cloud', 'SHOCK FIELD!', '#38BDF8'), m('gust', 'TIDAL PUSH!', '#22D3EE')],
  },
  invader: {
    style: 'Pixel lasers, warps and clone squads.',
    tip: 'Tap the pixel bolts.',
    moves: [m('spit', 'PIXEL BLAST!', '#4ADE80'), m('blink', 'WARP!', '#22D3EE'), m('summon', 'WAVE 2!', '#A3E635')],
  },
  salamander: {
    style: 'Lobs fireballs at traps and stomps the lava.',
    tip: 'Tap the fireballs. Avoid the circle.',
    moves: [m('lob', 'FIREBALL!', '#F97316'), m('slam', 'LAVA STOMP!', '#EF4444')],
  },
  dragon: {
    style: 'Storm gusts, lightning bolts and wyrmlings.',
    tip: 'Aim against the wind, tap the bolts.',
    moves: [m('gust', 'STORM WING!', '#93C5FD'), m('spit', 'LIGHTNING!', '#FDE047'), m('summon', 'WYRMLINGS!', '#C4B5FD')],
  },
  rhino: {
    style: 'A runaway horn-charge and ground pounds.',
    tip: 'After the charge he is exhausted!',
    moves: [m('charge', 'HORN RUSH!', '#F97316'), m('slam', 'GROUND POUND!', '#FB923C')],
  },
  robot: {
    style: 'Armour plating, rockets and robot squads.',
    tip: 'Tap the rockets, crack the plating.',
    moves: [m('shield', 'ARMOR ON!', '#94A3B8'), m('lob', 'ROCKETS!', '#F97316'), m('summon', 'BUILD BOTS!', '#FACC15')],
  },
  bat: {
    style: 'Sonic screams, warps and a bat swarm.',
    tip: 'Use traps while the weapons are silent.',
    moves: [m('screech', 'SONIC SCREAM!', '#C084FC'), m('blink', 'WING FLASH!', '#A78BFA'), m('summon', 'BAT SWARM!', '#7C3AED')],
  },
  mole: {
    style: 'Tunnels underneath, quakes the ground, throws dust.',
    tip: 'Hit him the moment he surfaces.',
    moves: [m('burrow', 'TUNNEL!', '#A16207'), m('slam', 'QUAKE!', '#F59E0B'), m('cloud', 'DUST STORM!', '#D6B98C')],
  },
  queenbee: {
    style: 'The Queen: stingers, royal jelly shell, swarm, rally!',
    tip: 'Use every tool: tap stingers, crack the shell.',
    moves: [m('summon', 'ROYAL SWARM!', '#FACC15'), m('spit', 'STINGERS!', '#FDE047'), m('shield', 'ROYAL JELLY!', '#FDBA74'), m('rally', 'BUZZ OFF!', '#FB923C')],
  },
};
