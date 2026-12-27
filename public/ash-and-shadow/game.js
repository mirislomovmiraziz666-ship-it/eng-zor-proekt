// ASH & SHADOW — Core Game Engine, Renderer, Combat & Progression

const SAVE_KEY = "ash_and_shadow_save_v1";
const W = 1280;
const H = 720;
const GROUND_Y = 605;
const ARENA_LEFT = 75;
const ARENA_RIGHT = 1205;
const GRAVITY = 2150;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = (id) => document.getElementById(id);

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function findById(list, id) {
  return list.find((item) => item.id === id) || list[0];
}

function createDefaultSave() {
  const actProgress = {};
  ACTS.forEach((a) => {
    actProgress[a.id] = {
      tournament: 0,
      guards: 0,
      survivalBest: 0,
      challenges: 0,
      bossBeaten: false
    };
  });
  return {
    level: 1,
    xp: 0,
    coins: 80,
    shards: 10,
    unlockedAct: 1,
    selectedAct: 1,
    interlude: false,
    ownedWeapons: ["fists"],
    ownedArmors: ["cloth"],
    ownedHelms: ["band"],
    ownedRanged: ["shuriken"],
    ownedMagics: ["fireball"],
    equipped: {
      weapon: "fists",
      armor: "cloth",
      helm: "band",
      ranged: "shuriken",
      magic: "fireball"
    },
    upgrades: {}, // { itemId: level }
    weaponEnchant: null,
    actProgress
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      equipped: { ...def.equipped, ...(parsed.equipped || {}) },
      upgrades: { ...(parsed.upgrades || {}) },
      actProgress: { ...def.actProgress, ...(parsed.actProgress || {}) }
    };
  } catch {
    return createDefaultSave();
  }
}

let save = loadSave();

function persistSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {}
}

function xpForLevel(lvl) {
  return Math.round(90 + lvl * lvl * 28);
}

function getUpgradeLevel(id) {
  return save.upgrades[id] || 0;
}

function getUpgradeCost(baseCost, lvl) {
  const base = Math.max(90, baseCost * 0.45);
  return Math.round(base * Math.pow(1.48, lvl));
}

function computePlayerStats() {
  const weapon = findById(WEAPONS, save.equipped.weapon);
  const armor = findById(ARMORS, save.equipped.armor);
  const helm = findById(HELMS, save.equipped.helm);
  const ranged = findById(RANGED, save.equipped.ranged);
  const magic = findById(MAGICS, save.equipped.magic);

  const wMult = 1 + getUpgradeLevel(weapon.id) * 0.16;
  const aMult = 1 + getUpgradeLevel(armor.id) * 0.15;
  const hMult = 1 + getUpgradeLevel(helm.id) * 0.14;
  const rMult = 1 + getUpgradeLevel(ranged.id) * 0.16;
  const mMult = 1 + getUpgradeLevel(magic.id) * 0.18;

  const enchantBonusCrit = save.weaponEnchant === "precision" ? 0.18 : 0;

  return {
    weapon,
    armor,
    helm,
    ranged,
    magic,
    maxHp: Math.round((armor.hp * aMult + helm.hp * hMult) + (save.level - 1) * 14),
    atk: Math.round(weapon.dmg * wMult + (save.level - 1) * 2.2),
    def: clamp(armor.def + getUpgradeLevel(armor.id) * 0.015, 0, 0.62),
    headDef: clamp(helm.headDef + getUpgradeLevel(helm.id) * 0.015, 0, 0.60),
    crit: clamp(weapon.crit + enchantBonusCrit, 0.05, 0.65),
    rangedDmg: Math.round(ranged.dmg * rMult),
    magicDmg: Math.round(magic.dmg * mMult),
    enchant: save.weaponEnchant
  };
}

// ======================================================
// STATE & INPUT
// ======================================================
let screen = "title"; // "title" | "hub" | "fight" | "result"
let isPaused = false;
let currentSlot = "weapon";
let activeFight = null;
let keys = {};
let ambientParticles = [];
let particles = [];
let slashArcs = [];
let floatingTexts = [];
let projectiles = [];
let afterimages = [];
let hitFlashes = [];
let lightningFlash = 0;
let lavaTimer = 0;
let screenShake = 0;
let hitstop = 0;
let slowMo = 1;
let bgTime = 0;
let lastTime = performance.now();

let player = null;
let enemy = null;

function initAmbient(theme) {
  ambientParticles = [];
  const count = theme === "rain" ? 95 : theme === "ice" ? 65 : theme === "forge" ? 55 : theme === "bamboo" ? 36 : 45;
  for (let i = 0; i < count; i++) {
    ambientParticles.push({
      x: rand(0, W),
      y: rand(0, H),
      vx: theme === "rain" ? rand(-240, -180) : theme === "ice" ? rand(-35, 35) : rand(-28, 28),
      vy: theme === "rain" ? rand(760, 980) : theme === "forge" ? rand(-120, -45) : theme === "ice" ? rand(55, 115) : rand(-20, 35),
      size: rand(1.5, 4.5),
      alpha: rand(0.25, 0.75)
    });
  }
}

initAmbient(findById(ACTS, save.selectedAct).theme);

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  const justPressed = !keys[e.code];
  keys[e.code] = true;

  if (e.code === "Escape" && screen === "fight") {
    togglePause();
    return;
  }
  if (screen === "fight" && !isPaused && justPressed && activeFight && activeFight.phase === "fighting") {
    handlePlayerActionKey(e.code);
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function isLeft() { return keys["KeyA"] || keys["ArrowLeft"]; }
function isRight() { return keys["KeyD"] || keys["ArrowRight"]; }
function isUp() { return keys["KeyW"] || keys["ArrowUp"]; }
function isDown() { return keys["KeyS"] || keys["ArrowDown"]; }

function handlePlayerActionKey(code) {
  if (!player || player.state === "ko") return;
  if (code === "KeyJ" || code === "KeyZ") {
    const type = !player.onGround ? "air_weapon" : isDown() ? "low_weapon" : isUp() ? "heavy_weapon" : "weapon";
    startAttack(player, type);
  } else if (code === "KeyK" || code === "KeyX") {
    const type = !player.onGround ? "air_kick" : isDown() ? "sweep" : "kick";
    startAttack(player, type);
  } else if (code === "KeyL" || code === "KeyC") {
    throwRanged(player, enemy);
  } else if (code === "KeyU" || code === "KeyV" || code === "Space") {
    castMagic(player, enemy);
  } else if (code === "ShiftLeft" || code === "ShiftRight") {
    startDash(player);
  }
}

// ======================================================
// FIGHTER FACTORY & COMBAT
// ======================================================
function createFighter(opts) {
  const scarf = [];
  for (let i = 0; i < 6; i++) {
    scarf.push({ x: opts.x, y: GROUND_Y - 122 });
  }
  return {
    id: opts.id,
    name: opts.name,
    isPlayer: !!opts.isPlayer,
    x: opts.x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: opts.facing || 1,
    onGround: true,
    maxHp: opts.maxHp,
    hp: opts.maxHp,
    hpTrail: opts.maxHp,
    atk: opts.atk,
    def: opts.def || 0,
    headDef: opts.headDef || 0,
    crit: opts.crit || 0.12,
    weapon: opts.weapon,
    ranged: opts.ranged,
    rangedDmg: opts.rangedDmg || 14,
    magic: opts.magic,
    magicDmg: opts.magicDmg || 32,
    enchant: opts.enchant || null,
    eyeColor: opts.eyeColor || "#fff",
    scarfColor: opts.scarfColor || "#e03a3e",
    helmId: opts.helmId || "band",
    aiLevel: opts.aiLevel || 0.45,
    aiCooldown: 0.35,
    aiBlockTimer: 0,
    magicCharge: opts.isPlayer ? 35 : 15,
    rangedCd: 0,
    state: "idle", // idle, walk, crouch, jump, dash, attack, block, hitstun, stun, ko
    stateTimer: 0,
    attackType: null,
    attackDur: 0,
    attackHitStart: 0,
    attackHitEnd: 0,
    attackHasHit: false,
    attackDmgMult: 1,
    attackRange: 80,
    attackLow: false,
    attackHigh: false,
    dashDir: 1,
    invuln: 0,
    bleedTimer: 0,
    bleedTick: 0,
    slowTimer: 0,
    flashTimer: 0,
    walkCycle: 0,
    combo: 0,
    comboTimer: 0,
    scarf
  };
}

const ATTACK_SPECS = {
  weapon:       { dur: 0.34, start: 0.10, end: 0.22, mult: 1.0, rangeBonus: 0, push: 190, lunge: 130, low: false, high: false },
  heavy_weapon: { dur: 0.46, start: 0.17, end: 0.31, mult: 1.48, rangeBonus: 16, push: 340, lunge: 180, low: false, high: true },
  low_weapon:   { dur: 0.34, start: 0.11, end: 0.23, mult: 0.96, rangeBonus: 10, push: 170, lunge: 110, low: true, high: false },
  air_weapon:   { dur: 0.32, start: 0.08, end: 0.24, mult: 1.12, rangeBonus: 12, push: 210, lunge: 80, low: false, high: true },
  kick:         { dur: 0.32, start: 0.09, end: 0.21, mult: 0.85, rangeBonus: -4, push: 270, lunge: 110, low: false, high: true },
  sweep:        { dur: 0.38, start: 0.12, end: 0.25, mult: 0.92, rangeBonus: 8, push: 190, lunge: 170, low: true, high: false },
  air_kick:     { dur: 0.34, start: 0.08, end: 0.26, mult: 1.05, rangeBonus: 6, push: 280, lunge: 95, low: false, high: true }
};

function startAttack(f, type) {
  if (["attack", "dash", "hitstun", "stun", "ko"].includes(f.state)) return;
  const spec = ATTACK_SPECS[type] || ATTACK_SPECS.weapon;
  const isWeaponAtk = type.includes("weapon");
  const spd = isWeaponAtk ? (f.weapon.speed || 1) : 1.08;
  const slowMult = f.slowTimer > 0 ? 0.72 : 1;
  const effectiveSpd = spd * slowMult;

  f.state = "attack";
  f.attackType = type;
  f.attackDur = spec.dur / effectiveSpd;
  f.stateTimer = f.attackDur;
  f.attackHitStart = spec.start / effectiveSpd;
  f.attackHitEnd = spec.end / effectiveSpd;
  f.attackHasHit = false;
  f.attackDmgMult = spec.mult;
  f.attackLow = spec.low;
  f.attackHigh = spec.high;
  f.attackRange = (isWeaponAtk ? f.weapon.range : 94) + spec.rangeBonus;

  if (f.onGround) {
    f.vx = f.facing * spec.lunge;
  }
  sfx.playSwing(isWeaponAtk ? (f.weapon.speed || 1) : 1.25);

  if (isWeaponAtk) {
    slashArcs.push({
      x: f.x + f.facing * 26,
      y: f.y - (f.attackLow ? 62 : 98),
      facing: f.facing,
      radius: f.attackRange * 0.88,
      color: f.weapon.color || "#fde68a",
      life: 0.2,
      maxLife: 0.2,
      style: f.weapon.style,
      high: f.attackHigh,
      low: f.attackLow
    });
  }
}

function startDash(f) {
  if (["dash", "hitstun", "stun", "ko"].includes(f.state)) return;
  const moveDir = f.isPlayer ? (isLeft() ? -1 : isRight() ? 1 : f.facing) : f.facing;
  f.state = "dash";
  f.stateTimer = 0.22;
  f.dashDir = moveDir;
  f.invuln = 0.22;
  sfx.playSwing(1.55);
  spawnBurst(f.x, f.y - 40, "#cbd5e1", 10, 140);
}

function throwRanged(attacker, target) {
  if (attacker.rangedCd > 0) return;
  if (["hitstun", "stun", "ko", "dash"].includes(attacker.state)) return;
  if (!attacker.ranged) return;
  attacker.rangedCd = attacker.ranged.cooldown || 3.2;
  attacker.state = "attack";
  attacker.attackType = "throw";
  attacker.attackDur = 0.22;
  attacker.stateTimer = 0.22;
  attacker.attackHasHit = true;

  const dir = attacker.x <= target.x ? 1 : -1;
  attacker.facing = dir;
  projectiles.push({
    kind: "ranged",
    owner: attacker,
    target,
    x: attacker.x + dir * 34,
    y: attacker.y - 100,
    vx: dir * (attacker.ranged.speed || 700),
    dmg: attacker.rangedDmg,
    color: attacker.ranged.color || "#e5e7eb",
    rot: 0,
    radius: 14,
    life: 2.2
  });
  sfx.playRanged();
}

function castMagic(attacker, target) {
  if (attacker.magicCharge < 100) return;
  if (["hitstun", "stun", "ko", "dash"].includes(attacker.state)) return;
  if (!attacker.magic) return;

  attacker.magicCharge = 0;
  attacker.state = "attack";
  attacker.attackType = "magic";
  attacker.attackDur = 0.36;
  attacker.stateTimer = 0.36;
  attacker.attackHasHit = true;
  attacker.invuln = 0.2;
  sfx.playMagic();

  const dir = attacker.x <= target.x ? 1 : -1;
  attacker.facing = dir;

  if (attacker.magic.id === "lightning") {
    lightningFlash = 0.55;
    screenShake = Math.max(screenShake, 14);
    for (let i = 0; i < 24; i++) {
      particles.push({
        x: target.x + rand(-25, 25),
        y: rand(0, target.y - 20),
        vx: rand(-180, 180),
        vy: rand(-160, 160),
        color: attacker.magic.color,
        size: rand(2, 5),
        life: rand(0.18, 0.42),
        maxLife: 0.42
      });
    }
    applyDamage(attacker, target, attacker.magicDmg, { isMagic: true, isHead: true, ignoreBlock: true });
  } else {
    projectiles.push({
      kind: attacker.magic.id,
      owner: attacker,
      target,
      x: attacker.x + dir * 48,
      y: attacker.y - 95,
      vx: dir * (attacker.magic.id === "frost_wave" ? 640 : 760),
      dmg: attacker.magicDmg,
      color: attacker.magic.color,
      rot: 0,
      radius: attacker.magic.id === "shadow_burst" ? 36 : 26,
      life: 2.0
    });
  }
}

function isBlocking(defender, attacker) {
  if (defender.state === "block") return true;
  if (!defender.onGround || ["attack", "dash", "hitstun", "stun", "ko"].includes(defender.state)) return false;
  if (defender.isPlayer) {
    const away = attacker.x > defender.x ? isLeft() : isRight();
    return away;
  }
  return defender.aiBlockTimer > 0;
}

function applyDamage(attacker, defender, rawDmg, opts = {}) {
  if (defender.state === "ko") return;
  if (defender.invuln > 0 && !opts.ignoreBlock) return;

  const challenge = activeFight?.challenge;
  let dmg = rawDmg;

  if (challenge?.id === "fragile") {
    dmg *= 2.15;
  }

  const blocked = !opts.ignoreBlock && isBlocking(defender, attacker);
  let isCrit = false;
  let isHead = !!opts.isHead;

  if (!blocked) {
    if (isHead) dmg *= 1.24 - defender.headDef * 0.55;
    if (Math.random() < attacker.crit) {
      isCrit = true;
      dmg *= 1.55;
    }
  }

  dmg *= 1 - defender.def;
  if (blocked) dmg *= 0.22;
  dmg = Math.max(2, Math.round(dmg));

  defender.hp = Math.max(0, defender.hp - dmg);
  defender.flashTimer = 0.14;

  // Magic charge
  attacker.magicCharge = clamp(attacker.magicCharge + (blocked ? 6 : 14), 0, 100);
  defender.magicCharge = clamp(defender.magicCharge + (blocked ? 8 : 11), 0, 100);

  const pushDir = defender.x >= attacker.x ? 1 : -1;
  defender.vx = pushDir * (blocked ? 150 : (opts.push || 230));

  if (blocked) {
    defender.state = "block";
    defender.stateTimer = 0.18;
    sfx.playBlock();
    spawnBurst(defender.x - pushDir * 16, defender.y - 96, "#7dd3fc", 10, 180);
    addFloatText(defender.x, defender.y - 145, `БЛОК -${dmg}`, "#7dd3fc", 16);
  } else {
    defender.state = "hitstun";
    defender.stateTimer = isCrit ? 0.34 : 0.24;
    if (defender.hp <= 0) {
      defender.state = "ko";
      defender.vy = -340;
      defender.onGround = false;
      slowMo = 0.28;
      screenShake = 18;
      hitstop = 0.14;
      sfx.playHit(true, true);
      spawnBurst(defender.x, defender.y - 90, "#facc15", 28, 340);
      addFloatText(defender.x, defender.y - 155, "К.О.!", "#facc15", 34);
    } else {
      hitstop = isCrit ? 0.085 : 0.045;
      screenShake = Math.max(screenShake, isCrit ? 12 : 6);
      sfx.playHit(dmg > 28, isCrit);
      const hitY = defender.y - (isHead ? 128 : 96);
      hitFlashes.push({
        x: (attacker.x + defender.x) * 0.5 + (defender.x >= attacker.x ? 12 : -12),
        y: hitY,
        r: isCrit ? 52 : 34,
        color: isCrit ? "#fde047" : "#ffffff",
        life: 0.14,
        maxLife: 0.14
      });
      spawnBurst(defender.x, hitY, isCrit ? "#facc15" : "#ff6b6b", isCrit ? 18 : 11, isCrit ? 290 : 210);
      const label = isCrit ? `КРИТ! -${dmg}` : isHead ? `ГОЛОВА! -${dmg}` : `-${dmg}`;
      addFloatText(defender.x, defender.y - (isHead ? 162 : 140), label, isCrit ? "#facc15" : isHead ? "#ff9f43" : "#ff6b6b", isCrit ? 24 : 18);
    }

    // Combo
    attacker.combo += 1;
    attacker.comboTimer = 2.0;

    // Enchantments / Vampirism
    if (attacker.enchant === "bleed" && Math.random() < 0.35) {
      defender.bleedTimer = 3.0;
      addFloatText(defender.x, defender.y - 175, "КРОВОТЕЧЕНИЕ", "#ff4b5c", 13);
    }
    if (attacker.enchant === "lifesteal" || (!attacker.isPlayer && challenge?.id === "vamp")) {
      const heal = Math.max(2, Math.round(dmg * 0.25));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      addFloatText(attacker.x, attacker.y - 150, `+${heal} HP`, "#4ade80", 14);
    }
    if (attacker.enchant === "stun" && defender.hp > 0 && Math.random() < 0.20) {
      defender.state = "stun";
      defender.stateTimer = 0.8;
      addFloatText(defender.x, defender.y - 175, "ОГЛУШЁН!", "#ffd24d", 15);
    }
    if (attacker.enchant === "frost" || opts.frost) {
      defender.slowTimer = 2.6;
      addFloatText(defender.x, defender.y - 175, "ХОЛОД", "#7dd3fc", 13);
    }
  }

  if (defender.hp <= 0 && activeFight && activeFight.phase === "fighting") {
    onRoundEnd(attacker.isPlayer ? "player" : "enemy");
  }
}

function spawnBurst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const ang = rand(0, Math.PI * 2);
    const sp = rand(speed * 0.3, speed);
    particles.push({
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - 60,
      color,
      size: rand(2, 5.5),
      life: rand(0.18, 0.45),
      maxLife: 0.45
    });
  }
}

function addFloatText(x, y, text, color, size = 18) {
  floatingTexts.push({
    x: x + rand(-16, 16),
    y,
    vy: -68,
    text,
    color,
    size,
    life: 0.85,
    maxLife: 0.85
  });
}

// ======================================================
// FIGHT ORCHESTRATION
// ======================================================
function startFight(mode, options = {}) {
  sfx.ensure();
  const act = findById(ACTS, save.selectedAct);
  const pStats = computePlayerStats();
  const interludeMult = save.interlude ? 1.55 : 1.0;

  let enemyConfig = null;
  let roundsToWin = 2;
  let challenge = null;

  if (mode === "tournament") {
    const prog = save.actProgress[act.id].tournament;
    const scale = 0.82 + prog * 0.085;
    const wPool = ["fists", "daggers", "katana", "naginata", "hammer"];
    const wId = wPool[Math.min(wPool.length - 1, Math.floor((act.id + prog) / 2))];
    enemyConfig = {
      name: `Боец #${prog + 1}`,
      weapon: findById(WEAPONS, wId),
      magic: findById(MAGICS, act.boss.magic),
      hp: Math.round(act.boss.hp * 0.62 * scale * interludeMult),
      atk: Math.round(act.boss.atk * 0.68 * scale * interludeMult),
      ai: clamp(act.boss.ai - 0.16 + prog * 0.03, 0.25, 0.90),
      style: "ТУРНИР"
    };
    roundsToWin = 1;
  } else if (mode === "guard") {
    const gIdx = Math.min(act.guards.length - 1, save.actProgress[act.id].guards);
    const g = act.guards[gIdx];
    enemyConfig = {
      name: g.name,
      weapon: findById(WEAPONS, g.weapon),
      magic: findById(MAGICS, act.boss.magic),
      hp: Math.round(g.hp * interludeMult),
      atk: Math.round(g.atk * interludeMult),
      ai: g.ai,
      style: "СТРАЖ"
    };
    roundsToWin = 2;
  } else if (mode === "survival") {
    const wave = options.wave || 1;
    const wPool = ["fists", "daggers", "katana", "naginata", "claws"];
    enemyConfig = {
      name: `Тень (Волна ${wave})`,
      weapon: findById(WEAPONS, wPool[(wave - 1) % wPool.length]),
      magic: findById(MAGICS, act.boss.magic),
      hp: Math.round(act.boss.hp * (0.48 + wave * 0.09) * interludeMult),
      atk: Math.round(act.boss.atk * (0.58 + wave * 0.06) * interludeMult),
      ai: clamp(0.32 + wave * 0.055, 0.3, 0.9),
      style: `ВОЛНА ${wave}`
    };
    roundsToWin = 1;
  } else if (mode === "challenge") {
    const cIdx = save.actProgress[act.id].challenges % CHALLENGE_POOL.length;
    challenge = CHALLENGE_POOL[cIdx];
    enemyConfig = {
      name: `Хранитель (${challenge.title})`,
      weapon: challenge.id === "bare" ? findById(WEAPONS, "fists") : findById(WEAPONS, act.boss.weapon),
      magic: findById(MAGICS, act.boss.magic),
      hp: Math.round(act.boss.hp * 0.82 * interludeMult),
      atk: Math.round(act.boss.atk * 0.85 * interludeMult),
      ai: clamp(act.boss.ai - 0.04, 0.35, 0.9),
      style: "ИСПЫТАНИЕ"
    };
    roundsToWin = 1;
  } else if (mode === "boss") {
    enemyConfig = {
      name: act.boss.name,
      weapon: findById(WEAPONS, act.boss.weapon),
      magic: findById(MAGICS, act.boss.magic),
      hp: Math.round(act.boss.hp * interludeMult),
      atk: Math.round(act.boss.atk * interludeMult),
      ai: act.boss.ai,
      style: save.interlude ? "ЗАТМЕНИЕ" : "БОСС"
    };
    roundsToWin = 2;
  } else if (mode === "practice") {
    enemyConfig = {
      name: "Манекен Додзё",
      weapon: findById(WEAPONS, "fists"),
      magic: findById(MAGICS, "fireball"),
      hp: 9999,
      atk: 0,
      ai: 0,
      style: "ТЕСТ"
    };
    roundsToWin = 1;
  }

  activeFight = {
    mode,
    act,
    roundsToWin,
    round: 1,
    pWins: 0,
    eWins: 0,
    timer: mode === "practice" ? 999 : 99,
    phase: mode === "practice" ? "fighting" : "intro",
    phaseTimer: mode === "practice" ? 0 : 1.5,
    challenge,
    wave: options.wave || 1,
    carryHp: options.carryHp ?? null,
    testWeaponId: options.testWeaponId || save.equipped.weapon,
    testMagicId: options.testMagicId || save.equipped.magic,
    enemyConfig
  };

  initAmbient(act.theme);
  setupRound(pStats);

  screen = "fight";
  isPaused = false;
  $("titleScreen").classList.add("hidden");
  $("hubScreen").classList.add("hidden");
  $("pauseModal").classList.add("hidden");
  $("resultModal").classList.add("hidden");
  $("fightHud").classList.remove("hidden");

  $("pName").textContent = "ТЕНЬ";
  $("pLevelBadge").textContent = `Ур. ${save.level}`;
  $("eName").textContent = enemyConfig.name.toUpperCase();
  $("eStyleBadge").textContent = enemyConfig.style;
  $("modeBadge").textContent = mode === "practice" ? "ТЕСТ В ДОДЗЁ" : mode === "boss" ? `АКТ ${act.id} • БОСС` : enemyConfig.style;

  if (mode === "practice") {
    $("practiceBar").classList.remove("hidden");
    renderPracticeBar();
    hideAnnounce();
  } else {
    $("practiceBar").classList.add("hidden");
  }

  if (challenge) {
    $("modBanner").textContent = `ПРАВИЛО: ${challenge.title.toUpperCase()} — ${challenge.desc}`;
    $("modBanner").classList.remove("hidden");
  } else {
    $("modBanner").classList.add("hidden");
  }

  renderRoundDots();
  if (mode !== "practice") {
    showAnnounce(`РАУНД ${activeFight.round}`, act.name.toUpperCase());
    sfx.playGong();
  }
}

function setupRound(pStats = computePlayerStats()) {
  const act = activeFight.act;
  const challenge = activeFight.challenge;
  const pWeapon = activeFight.mode === "practice"
    ? findById(WEAPONS, activeFight.testWeaponId || save.equipped.weapon)
    : challenge?.id === "bare" ? findById(WEAPONS, "fists") : pStats.weapon;

  const pMagic = activeFight.mode === "practice"
    ? findById(MAGICS, activeFight.testMagicId || save.equipped.magic)
    : pStats.magic;

  player = createFighter({
    id: "player",
    name: "ТЕНЬ",
    isPlayer: true,
    x: 340,
    facing: 1,
    maxHp: pStats.maxHp,
    atk: challenge?.id === "bare" ? Math.round(pStats.atk * 0.78) : pStats.atk,
    def: pStats.def,
    headDef: pStats.headDef,
    crit: pStats.crit,
    weapon: pWeapon,
    ranged: pStats.ranged,
    rangedDmg: pStats.rangedDmg,
    magic: pMagic,
    magicDmg: activeFight.mode === "practice" ? Math.round(pMagic.dmg * (1 + getUpgradeLevel(pMagic.id) * 0.18)) : pStats.magicDmg,
    enchant: pStats.enchant,
    eyeColor: "#38e8d6",
    scarfColor: "#e03a3e",
    helmId: pStats.helm.id
  });

  if (activeFight.mode === "survival" && activeFight.carryHp !== null) {
    player.hp = clamp(activeFight.carryHp, 20, player.maxHp);
    player.hpTrail = player.hp;
  }

  const ec = activeFight.enemyConfig;
  enemy = createFighter({
    id: "enemy",
    name: ec.name,
    isPlayer: false,
    x: 940,
    facing: -1,
    maxHp: ec.hp,
    atk: ec.atk,
    def: 0.05 + act.id * 0.02,
    headDef: 0.04 + act.id * 0.015,
    crit: 0.08 + act.id * 0.012,
    weapon: ec.weapon,
    ranged: findById(RANGED, "shuriken"),
    rangedDmg: Math.round(ec.atk * 0.8),
    magic: ec.magic,
    magicDmg: Math.round(ec.atk * 1.9),
    eyeColor: act.eyeColor,
    scarfColor: act.accent,
    helmId: act.id >= 6 ? "shadow_kabuto" : act.id === 4 ? "ice_crown" : act.id === 3 ? "iron_helm" : act.id === 2 ? "straw" : "band",
    aiLevel: ec.ai
  });

  projectiles = [];
  slashArcs = [];
  particles = [];
  floatingTexts = [];
  afterimages = [];
  hitFlashes = [];
  activeFight.timer = 99;
  lavaTimer = 0;
  slowMo = 1;
}

function showAnnounce(text, sub = "") {
  $("announceText").textContent = text;
  $("announceSub").textContent = sub;
  $("announceBox").classList.remove("hidden");
}

function hideAnnounce() {
  $("announceBox").classList.add("hidden");
}

function renderRoundDots() {
  const rtw = activeFight.roundsToWin;
  $("pRounds").innerHTML = Array.from({ length: rtw }, (_, i) => `<span class="round-dot ${i < activeFight.pWins ? "won" : ""}"></span>`).join("");
  $("eRounds").innerHTML = Array.from({ length: rtw }, (_, i) => `<span class="round-dot ${i < activeFight.eWins ? "won" : ""}"></span>`).join("");
}

function onRoundEnd(winner) {
  if (activeFight.phase !== "fighting") return;
  activeFight.phase = "round_over";
  activeFight.phaseTimer = 1.6;
  if (winner === "player") {
    activeFight.pWins += 1;
    showAnnounce("ПОБЕДА!", activeFight.mode === "boss" ? "СОПЕРНИК ПОВЕРЖЕН" : "");
  } else {
    activeFight.eWins += 1;
    showAnnounce("ПОРАЖЕНИЕ", "");
  }
  renderRoundDots();
}

function finishMatch(playerWon) {
  const f = activeFight;
  const act = f.act;
  const prog = save.actProgress[act.id];
  const rewards = [];

  if (f.mode === "survival") {
    if (playerWon) {
      const wave = f.wave;
      if (wave > prog.survivalBest) prog.survivalBest = wave;
      const healBack = Math.min(player.maxHp, Math.round(player.hp + player.maxHp * 0.22));
      save.coins += 45 + wave * 22 * act.id;
      save.shards += 3 + Math.floor(wave * 1.4);
      grantXp(40 + wave * 18);
      persistSave();
      showResult(true, `ВОЛНА ${wave} ПРОЙДЕНА`, [
        `+${45 + wave * 22 * act.id} монет`,
        `+${3 + Math.floor(wave * 1.4)} осколков`,
        `ХП восстановлено: ${healBack}/${player.maxHp}`
      ], "Следующая волна", () => startFight("survival", { wave: wave + 1, carryHp: healBack }));
      return;
    } else {
      persistSave();
      showResult(false, `ОСТАНОВЛЕН НА ВОЛНЕ ${f.wave}`, [`Рекорд: ${prog.survivalBest}`], "Заново", () => startFight("survival", { wave: 1 }));
      return;
    }
  }

  if (playerWon) {
    let coins = 75 * act.id;
    let shards = 4 + act.id * 2;
    let xp = 65 * act.id;

    if (f.mode === "tournament") {
      if (prog.tournament < 6) prog.tournament += 1;
      rewards.push("Турнир: +1");
    } else if (f.mode === "guard") {
      if (prog.guards < act.guards.length) prog.guards += 1;
      coins = Math.round(coins * 1.45);
      shards += 5;
      xp = Math.round(xp * 1.4);
      rewards.push("Телохранитель повержен!");
    } else if (f.mode === "challenge") {
      if (prog.challenges < 3) prog.challenges += 1;
      coins = Math.round(coins * 1.6);
      shards += 8;
      rewards.push("Испытание пройдено!");
    } else if (f.mode === "boss") {
      prog.bossBeaten = true;
      coins = Math.round(coins * 2.8);
      shards += 18;
      xp = Math.round(xp * 2.6);
      if (act.id < 7 && save.unlockedAct < act.id + 1) {
        save.unlockedAct = act.id + 1;
        save.selectedAct = act.id + 1;
        rewards.push(`Открыт Акт ${act.id + 1}!`);
      } else if (act.id === 7 && !save.interlude) {
        save.interlude = true;
        rewards.push("ОТКРЫТА ИНТЕРЛЮДИЯ!");
      }
    }

    save.coins += coins;
    save.shards += shards;
    const leveled = grantXp(xp);
    rewards.unshift(`+${coins} монет`, `+${shards} осколков`, `+${xp} опыта`);
    if (leveled) rewards.push(`НОВЫЙ УРОВЕНЬ: ${save.level}!`);
    persistSave();
    sfx.playBuy();
    showResult(true, f.mode === "boss" ? `${act.boss.name} ПОВЕРЖЕН!` : "ПОБЕДА!", rewards, "Дальше", () => openHub());
  } else {
    const consolation = 20 * act.id;
    save.coins += consolation;
    persistSave();
    showResult(false, "ТЫ ПОТЕРПЕЛ ПОРАЖЕНИЕ", [`+${consolation} монет`, "Прокачай снаряжение в Арсенале"], "Реванш", () => startFight(f.mode));
  }
}

function grantXp(amount) {
  save.xp += amount;
  let leveled = false;
  while (save.xp >= xpForLevel(save.level)) {
    save.xp -= xpForLevel(save.level);
    save.level += 1;
    leveled = true;
  }
  return leveled;
}

function showResult(won, title, rewardList, nextLabel, onNext) {
  screen = "result";
  $("resKicker").textContent = won ? "ПОБЕДА" : "ПОРАЖЕНИЕ";
  $("resKicker").className = "res-kicker" + (won ? "" : " lose");
  $("resTitle").textContent = title;
  $("resRewards").innerHTML = rewardList.map((r) => `<span class="reward-chip">${r}</span>`).join("");
  $("btnResNext").textContent = nextLabel;
  $("btnResNext").onclick = onNext;
  $("resultModal").classList.remove("hidden");
}

// ======================================================
// UPDATE LOOP
// ======================================================
function updateFighter(f, opp, dt) {
  // Trail
  f.hpTrail += (f.hp - f.hpTrail) * clamp(dt * 5, 0, 1);

  if (f.flashTimer > 0) f.flashTimer -= dt;
  if (f.invuln > 0) f.invuln -= dt;
  if (f.rangedCd > 0) f.rangedCd -= dt;
  if (f.slowTimer > 0) f.slowTimer -= dt;
  if (f.comboTimer > 0) {
    f.comboTimer -= dt;
    if (f.comboTimer <= 0) f.combo = 0;
  }

  // Bleed DoT
  if (f.bleedTimer > 0 && f.state !== "ko") {
    f.bleedTimer -= dt;
    f.bleedTick -= dt;
    if (f.bleedTick <= 0) {
      f.bleedTick = 0.65;
      const bDmg = Math.max(2, Math.round(f.maxHp * 0.025));
      f.hp = Math.max(1, f.hp - bDmg);
      addFloatText(f.x, f.y - 130, `-${bDmg}`, "#ff4b5c", 13);
    }
  }

  // Always face opponent when idle/walking
  if (["idle", "walk", "crouch", "block"].includes(f.state)) {
    f.facing = opp.x >= f.x ? 1 : -1;
  }

  if (f.stateTimer > 0) {
    f.stateTimer -= dt;
  }

  if (f.state === "dash") {
    f.vx = f.dashDir * 680;
    if (Math.random() < 0.72) {
      afterimages.push({ x: f.x, y: f.y, facing: f.facing, color: f.isPlayer ? "rgba(56,232,214,0.26)" : "rgba(244,63,94,0.26)", life: 0.22, maxLife: 0.22 });
    }
    if (f.stateTimer <= 0) f.state = "idle";
  } else if (f.state === "attack") {
    f.vx *= Math.pow(0.08, dt);
    if ((f.attackHigh || f.attackType === "air_kick") && Math.random() < 0.42) {
      afterimages.push({ x: f.x, y: f.y, facing: f.facing, color: f.isPlayer ? "rgba(255,255,255,0.14)" : "rgba(244,63,94,0.18)", life: 0.16, maxLife: 0.16 });
    }
    const elapsed = f.attackDur - f.stateTimer;
    if (!f.attackHasHit && elapsed >= f.attackHitStart && elapsed <= f.attackHitEnd) {
      const dx = Math.abs(f.x - opp.x);
      const dy = Math.abs(f.y - opp.y);
      const inFront = (opp.x - f.x) * f.facing >= -18;
      if (inFront && dx <= f.attackRange && dy < 115) {
        f.attackHasHit = true;
        const spec = ATTACK_SPECS[f.attackType] || ATTACK_SPECS.weapon;
        applyDamage(f, opp, f.atk * f.attackDmgMult, {
          push: spec.push,
          isHead: f.attackHigh && opp.state !== "crouch",
          ignoreBlock: f.weapon.style === "hammer" && f.attackHigh
        });
      }
    }
    if (f.stateTimer <= 0) f.state = f.onGround ? "idle" : "jump";
  } else if (["hitstun", "stun", "block"].includes(f.state)) {
    f.vx *= Math.pow(0.02, dt);
    if (f.stateTimer <= 0) f.state = "idle";
  } else if (f.state === "ko") {
    f.vx *= Math.pow(0.25, dt);
  } else if (activeFight && activeFight.phase === "fighting") {
    if (f.isPlayer) {
      updatePlayerControl(f, opp, dt);
    } else {
      updateEnemyAI(f, opp, dt);
    }
  } else {
    f.vx *= Math.pow(0.01, dt);
    if (f.onGround) f.state = "idle";
  }

  // Physics
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === "jump") f.state = "idle";
    }
  }
  f.x = clamp(f.x, ARENA_LEFT, ARENA_RIGHT);

  // Push fighters apart so they don't fully overlap (unless dashing)
  if (f.state !== "dash" && opp.state !== "dash") {
    const dist = Math.abs(f.x - opp.x);
    if (dist < 46 && Math.abs(f.y - opp.y) < 90) {
      const push = (46 - dist) * 0.5;
      if (f.x <= opp.x) f.x -= push;
      else f.x += push;
    }
  }

  // Scarf cloth trail
  let prevX = f.x - f.facing * 8;
  let prevY = f.y - 122 + (f.state === "crouch" ? 36 : 0);
  f.scarf.forEach((node, i) => {
    const targetX = prevX - f.facing * (12 + i * 2) + Math.sin(bgTime * 7 + i * 0.8) * 3;
    const targetY = prevY + 4 + i * 2;
    node.x += (targetX - node.x) * clamp(dt * 18, 0, 1);
    node.y += (targetY - node.y) * clamp(dt * 18, 0, 1);
    prevX = node.x;
    prevY = node.y;
  });
}

function updatePlayerControl(f, opp, dt) {
  const moveSpeed = (f.slowTimer > 0 ? 225 : 330);
  let dir = 0;
  if (isLeft()) dir -= 1;
  if (isRight()) dir += 1;

  if (isUp() && f.onGround) {
    f.vy = -790;
    f.onGround = false;
    f.state = "jump";
    f.vx = dir * moveSpeed;
    return;
  }

  if (isDown() && f.onGround) {
    f.state = "crouch";
    f.vx = 0;
    return;
  }

  if (dir !== 0) {
    f.vx = dir * moveSpeed * (dir === -f.facing ? 0.82 : 1);
    if (f.onGround) {
      f.state = "walk";
      f.walkCycle += dt * 11 * (dir === f.facing ? 1 : -1);
    }
  } else {
    f.vx = 0;
    if (f.onGround) f.state = "idle";
  }
}

function updateEnemyAI(f, opp, dt) {
  if (activeFight?.mode === "practice") {
    f.vx = 0;
    f.state = f.onGround ? "idle" : "jump";
    if (f.hp < f.maxHp * 0.25) {
      f.hp = f.maxHp;
      f.hpTrail = f.maxHp;
      addFloatText(f.x, f.y - 165, "ВОССТАНОВЛЕН", "#38c6b8", 14);
    }
    return;
  }
  const dist = Math.abs(f.x - opp.x);
  const lvl = f.aiLevel;
  const speed = (225 + lvl * 105) * (f.slowTimer > 0 ? 0.7 : 1);

  if (f.aiBlockTimer > 0) {
    f.aiBlockTimer -= dt;
    f.vx = 0;
    return;
  }

  f.aiCooldown -= dt;

  // React to player attack by blocking
  if (opp.state === "attack" && dist < 170 && Math.random() < lvl * 0.045) {
    f.aiBlockTimer = rand(0.28, 0.52);
    f.vx = 0;
    return;
  }

  if (f.aiCooldown <= 0) {
    // Use magic if ready
    if (f.magicCharge >= 100 && dist > 110 && dist < 560 && Math.random() < 0.55) {
      castMagic(f, opp);
      f.aiCooldown = rand(0.65, 1.15);
      return;
    }
    // Use ranged
    if (f.rangedCd <= 0 && dist > 230 && dist < 680 && Math.random() < 0.35 + lvl * 0.25) {
      throwRanged(f, opp);
      f.aiCooldown = rand(0.6, 1.0);
      return;
    }
    // Close combat
    if (dist <= f.weapon.range + 16) {
      const r = Math.random();
      if (r < 0.34) startAttack(f, "weapon");
      else if (r < 0.56) startAttack(f, "heavy_weapon");
      else if (r < 0.74) startAttack(f, "kick");
      else if (r < 0.88) startAttack(f, "sweep");
      else startAttack(f, "low_weapon");
      f.aiCooldown = rand(0.32, 0.92 - lvl * 0.42);
      return;
    }
  }

  // Movement
  if (dist > f.weapon.range * 0.88) {
    f.vx = f.facing * speed;
    if (f.onGround) {
      f.state = "walk";
      f.walkCycle += dt * 10;
    }
  } else {
    f.vx = 0;
    if (f.onGround) f.state = "idle";
  }
}

function updateFight(dt) {
  if (!activeFight) return;

  if (hitstop > 0) {
    hitstop -= dt;
    return;
  }
  const simDt = dt * slowMo;

  if (activeFight.phase === "intro") {
    activeFight.phaseTimer -= dt;
    if (activeFight.phaseTimer <= 0) {
      activeFight.phase = "fighting";
      hideAnnounce();
    }
  } else if (activeFight.phase === "fighting") {
    if (activeFight.mode !== "practice") {
      activeFight.timer = Math.max(0, activeFight.timer - simDt);
      if (activeFight.timer <= 0) {
        onRoundEnd(player.hp >= enemy.hp ? "player" : "enemy");
      }
    } else {
      player.magicCharge = Math.min(100, player.magicCharge + simDt * 18);
    }
    if (activeFight.challenge?.id === "lava" && player.onGround) {
      lavaTimer += simDt;
      if (lavaTimer >= 2.0) {
        lavaTimer = 0;
        const lDmg = Math.max(4, Math.round(player.maxHp * 0.045));
        player.hp = Math.max(1, player.hp - lDmg);
        addFloatText(player.x, player.y - 60, `ЛАВА -${lDmg}`, "#fb923c", 15);
      }
    }
  } else if (activeFight.phase === "round_over") {
    activeFight.phaseTimer -= dt;
    if (activeFight.phaseTimer <= 0) {
      hideAnnounce();
      if (activeFight.pWins >= activeFight.roundsToWin) {
        finishMatch(true);
      } else if (activeFight.eWins >= activeFight.roundsToWin) {
        finishMatch(false);
      } else {
        activeFight.round += 1;
        activeFight.phase = "intro";
        activeFight.phaseTimer = 1.4;
        setupRound();
        showAnnounce(`РАУНД ${activeFight.round}`, "");
        sfx.playGong();
      }
    }
  }

  updateFighter(player, enemy, simDt);
  updateFighter(enemy, player, simDt);

  // Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * simDt;
    p.rot += 16 * simDt;
    p.life -= simDt;

    const hitDist = Math.abs(p.x - p.target.x);
    if (hitDist < p.radius + 26 && Math.abs(p.y - (p.target.y - 88)) < 68) {
      applyDamage(p.owner, p.target, p.dmg, {
        isMagic: p.kind !== "ranged",
        frost: p.kind === "frost_wave",
        ignoreBlock: p.kind === "shadow_burst"
      });
      projectiles.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || p.x < -80 || p.x > W + 80) {
      projectiles.splice(i, 1);
    }
  }

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * simDt;
    pt.y += pt.vy * simDt;
    pt.vy += 420 * simDt;
    pt.life -= simDt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  // Slash arcs
  for (let i = slashArcs.length - 1; i >= 0; i--) {
    slashArcs[i].life -= simDt;
    if (slashArcs[i].life <= 0) slashArcs.splice(i, 1);
  }

  // Afterimages & hit flashes
  for (let i = afterimages.length - 1; i >= 0; i--) {
    afterimages[i].life -= dt;
    if (afterimages[i].life <= 0) afterimages.splice(i, 1);
  }
  for (let i = hitFlashes.length - 1; i >= 0; i--) {
    hitFlashes[i].life -= dt;
    if (hitFlashes[i].life <= 0) hitFlashes.splice(i, 1);
  }

  // Float texts
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  updateFightHud();
}

function updateFightHud() {
  if (!player || !enemy || !activeFight) return;
  $("pHpBar").style.width = `${(player.hp / player.maxHp) * 100}%`;
  $("pHpTrail").style.width = `${(player.hpTrail / player.maxHp) * 100}%`;
  $("pHpText").textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;

  $("eHpBar").style.width = `${(enemy.hp / enemy.maxHp) * 100}%`;
  $("eHpTrail").style.width = `${(enemy.hpTrail / enemy.maxHp) * 100}%`;
  $("eHpText").textContent = `${Math.ceil(enemy.hp)}/${enemy.maxHp}`;

  const pm = $("pMagicBar");
  pm.style.width = `${player.magicCharge}%`;
  pm.classList.toggle("ready", player.magicCharge >= 100);
  $("eMagicBar").style.width = `${enemy.magicCharge}%`;

  const pR = player.ranged ? 1 - clamp(player.rangedCd / player.ranged.cooldown, 0, 1) : 1;
  $("pRangedBar").style.width = `${pR * 100}%`;
  const eR = enemy.ranged ? 1 - clamp(enemy.rangedCd / enemy.ranged.cooldown, 0, 1) : 1;
  $("eRangedBar").style.width = `${eR * 100}%`;

  // Sync mobile touch button states
  const tcMagic = document.querySelector(".tc-magic");
  if (tcMagic) tcMagic.classList.toggle("ready", player.magicCharge >= 100);
  const tcRanged = document.querySelector(".tc-ranged");
  if (tcRanged) tcRanged.classList.toggle("cooldown", player.rangedCd > 0);

  $("timerDisplay").textContent = activeFight.mode === "practice" ? "∞" : String(Math.ceil(activeFight.timer)).padStart(2, "0");

  if (player.combo >= 2) {
    $("comboNum").textContent = player.combo;
    $("comboBox").classList.remove("hidden");
  } else {
    $("comboBox").classList.add("hidden");
  }
}

// ======================================================
// RENDERER
// ======================================================
// ======================================================
// ARENA BACKGROUND IMAGES
// ======================================================
const BG_IMAGES = {};
const ACT_BG_FILES = {
  rain: "assets/act5_storm.jpg",
  bamboo: "assets/act2_bamboo.jpg",
  forge: "assets/act3_forge.jpg",
  ice: "assets/act4_ice.jpg",
  storm: "assets/act5_storm.jpg",
  catacomb: "assets/act6_catacomb.jpg",
  void: "assets/act7_void.jpg"
};

Object.entries(ACT_BG_FILES).forEach(([theme, src]) => {
  const img = new Image();
  img.src = src;
  BG_IMAGES[theme] = img;
});

const ICON_SOUND_ON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg>`;
const ICON_SOUND_OFF = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>`;
const ICON_LOCK = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" style="vertical-align:-2px"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
const ICON_CROWN = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" style="vertical-align:-2px"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4z"/></svg>`;

function renderBackground(theme, dt) {
  bgTime += dt;
  const bgImg = BG_IMAGES[theme];
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    // Cover-fit image into 1280x720 canvas
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const canvasRatio = W / H;
    let dw = W, dh = H, dx = 0, dy = 0;
    if (imgRatio > canvasRatio) {
      dw = H * imgRatio;
      dx = (W - dw) / 2;
    } else {
      dh = W / imgRatio;
      dy = (H - dh) / 2;
    }
    ctx.drawImage(bgImg, dx, dy, dw, dh);
    if (theme === "rain") {
      ctx.fillStyle = "rgba(12, 24, 48, 0.36)";
      ctx.fillRect(0, 0, W, H);
    }
    // Subtle dark vignette at bottom so silhouettes pop clearly
    const v = ctx.createLinearGradient(0, GROUND_Y - 110, 0, H);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(6,5,10,0.68)");
    ctx.fillStyle = v;
    ctx.fillRect(0, GROUND_Y - 110, W, H - (GROUND_Y - 110));
    if (activeFight?.challenge?.id === "lava") {
      ctx.fillStyle = "rgba(251, 146, 60, 0.72)";
      ctx.fillRect(0, GROUND_Y, W, 4);
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);

  if (theme === "rain") {
    g.addColorStop(0, "#10172b");
    g.addColorStop(0.55, "#24304d");
    g.addColorStop(1, "#0d111a");
  } else if (theme === "bamboo") {
    g.addColorStop(0, "#0b2220");
    g.addColorStop(0.58, "#1e4b40");
    g.addColorStop(1, "#091512");
  } else if (theme === "forge") {
    g.addColorStop(0, "#240c0c");
    g.addColorStop(0.55, "#7c2d12");
    g.addColorStop(1, "#180807");
  } else if (theme === "ice") {
    g.addColorStop(0, "#0f1e36");
    g.addColorStop(0.55, "#3b6e94");
    g.addColorStop(1, "#0f1b2b");
  } else if (theme === "storm") {
    g.addColorStop(0, "#140b29");
    g.addColorStop(0.55, "#3b2366");
    g.addColorStop(1, "#0b0714");
  } else if (theme === "catacomb") {
    g.addColorStop(0, "#1f0912");
    g.addColorStop(0.55, "#4c1424");
    g.addColorStop(1, "#0d0407");
  } else {
    g.addColorStop(0, "#07030c");
    g.addColorStop(0.52, "#350d28");
    g.addColorStop(1, "#050208");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Moon / Sun / Eclipse
  const moonX = W * 0.5;
  const moonY = 235;
  const moonR = theme === "void" ? 135 : 108;
  ctx.save();
  if (theme === "void") {
    const glow = ctx.createRadialGradient(moonX, moonY, moonR * 0.7, moonX, moonY, moonR * 1.9);
    glow.addColorStop(0, "rgba(244,63,94,0.85)");
    glow.addColorStop(1, "rgba(244,63,94,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#08030a";
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    const glowColor = theme === "forge" ? "rgba(251,146,60,0.5)" : theme === "ice" ? "rgba(186,230,253,0.45)" : theme === "bamboo" ? "rgba(167,243,208,0.4)" : "rgba(254,243,199,0.42)";
    const glow = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 2.1);
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme === "forge" ? "#fed7aa" : theme === "storm" ? "#e9d5ff" : "#fef9c3";
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Distant mountains & pagoda silhouettes
  ctx.fillStyle = "rgba(8, 8, 14, 0.55)";
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(0, 440);
  ctx.lineTo(180, 360);
  ctx.lineTo(390, 460);
  ctx.lineTo(640, 375);
  ctx.lineTo(880, 455);
  ctx.lineTo(1090, 350);
  ctx.lineTo(1280, 430);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Bamboo stalks or pillars
  if (theme === "bamboo") {
    ctx.fillStyle = "rgba(5, 18, 14, 0.72)";
    for (let x = 60; x < W; x += 120) {
      const sway = Math.sin(bgTime * 0.9 + x) * 6;
      ctx.fillRect(x + sway, 0, 14, GROUND_Y);
    }
  } else {
    // Classic Japanese Torii gate silhouette center
    ctx.fillStyle = "rgba(7, 6, 12, 0.85)";
    ctx.fillRect(500, 310, 22, GROUND_Y - 310);
    ctx.fillRect(758, 310, 22, GROUND_Y - 310);
    ctx.fillRect(455, 310, 370, 20);
    ctx.fillRect(475, 355, 330, 14);
  }

  // Ground
  ctx.fillStyle = "#08070d";
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = activeFight?.challenge?.id === "lava" ? "rgba(251, 146, 60, 0.65)" : "rgba(255, 255, 255, 0.14)";
  ctx.fillRect(0, GROUND_Y, W, 3);
  } // end fallback procedural background

  // Ambient particles (rain, snow, embers, leaves)
  ctx.save();
  ambientParticles.forEach((ap) => {
    ap.x += ap.vx * dt;
    ap.y += ap.vy * dt;
    if (ap.y > H) { ap.y = -10; ap.x = rand(0, W); }
    if (ap.y < -15) { ap.y = H + 5; ap.x = rand(0, W); }
    if (ap.x < -20) ap.x = W + 10;
    if (ap.x > W + 20) ap.x = -10;

    ctx.globalAlpha = ap.alpha;
    if (theme === "rain") {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ap.x, ap.y);
      ctx.lineTo(ap.x + ap.vx * 0.025, ap.y + ap.vy * 0.025);
      ctx.stroke();
    } else {
      ctx.fillStyle = theme === "forge" ? "#fb923c" : theme === "bamboo" ? "#86efac" : theme === "ice" ? "#e0f2fe" : "#fda4af";
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, ap.size, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();

  if (theme === "storm" && Math.random() < 0.004) {
    lightningFlash = 0.35;
  }
  if (lightningFlash > 0) {
    ctx.fillStyle = `rgba(235, 225, 255, ${lightningFlash})`;
    ctx.fillRect(0, 0, W, H);
    lightningFlash = Math.max(0, lightningFlash - dt * 1.9);
  }
}

function drawLimb(x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawHelmSilhouette(headX, headY, dir, helmId, bodyColor, eyeColor) {
  ctx.save();
  ctx.fillStyle = bodyColor;
  if (helmId === "straw") {
    ctx.beginPath();
    ctx.moveTo(headX - 30, headY - 4);
    ctx.lineTo(headX, headY - 26);
    ctx.lineTo(headX + 30, headY - 4);
    ctx.quadraticCurveTo(headX, headY + 2, headX - 30, headY - 4);
    ctx.fill();
  } else if (helmId === "shadow_kabuto") {
    ctx.beginPath();
    ctx.moveTo(headX - 20, headY + 2);
    ctx.lineTo(headX - 18, headY - 16);
    ctx.lineTo(headX + 18, headY - 16);
    ctx.lineTo(headX + 20, headY + 2);
    ctx.closePath();
    ctx.fill();
    // Crescent horns
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 14);
    ctx.quadraticCurveTo(headX - dir * 16, headY - 28, headX - dir * 24, headY - 36);
    ctx.moveTo(headX, headY - 14);
    ctx.quadraticCurveTo(headX + dir * 16, headY - 28, headX + dir * 24, headY - 36);
    ctx.stroke();
  } else if (helmId === "iron_helm") {
    ctx.beginPath();
    ctx.arc(headX, headY - 2, 18, Math.PI, 0);
    ctx.lineTo(headX + 20, headY + 8);
    ctx.lineTo(headX - 20, headY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(headX + dir * 2, headY - 14);
    ctx.lineTo(headX + dir * 12, headY - 30);
    ctx.lineTo(headX + dir * 10, headY - 12);
    ctx.closePath();
    ctx.fill();
  } else if (helmId === "ice_crown") {
    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.moveTo(headX - 16, headY - 8);
    ctx.lineTo(headX - 12, headY - 28);
    ctx.lineTo(headX - 4, headY - 14);
    ctx.lineTo(headX, headY - 32);
    ctx.lineTo(headX + 4, headY - 14);
    ctx.lineTo(headX + 12, headY - 28);
    ctx.lineTo(headX + 16, headY - 8);
    ctx.closePath();
    ctx.fill();
  } else if (helmId === "band") {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(headX - 15, headY - 6);
    ctx.lineTo(headX + 15, headY - 6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWeapon(handX, handY, angle, weapon, facing) {
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(angle);
  ctx.strokeStyle = weapon.color || "#e5e7eb";
  ctx.fillStyle = weapon.color || "#e5e7eb";

  if (weapon.style === "katana" || weapon.style === "shadow") {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(-10, -3, 18, 6);
    ctx.strokeStyle = weapon.color;
    ctx.lineWidth = weapon.style === "shadow" ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.quadraticCurveTo(50, -6, weapon.style === "shadow" ? 96 : 82, -2);
    ctx.stroke();
  } else if (weapon.style === "naginata") {
    ctx.strokeStyle = "#3f2e21";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(74, 0);
    ctx.stroke();
    ctx.fillStyle = weapon.color;
    ctx.beginPath();
    ctx.moveTo(72, -6);
    ctx.lineTo(118, 0);
    ctx.lineTo(72, 6);
    ctx.closePath();
    ctx.fill();
  } else if (weapon.style === "hammer") {
    ctx.strokeStyle = "#3f2e21";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(62, 0);
    ctx.stroke();
    ctx.fillStyle = weapon.color;
    ctx.fillRect(52, -20, 26, 40);
  } else if (weapon.style === "daggers" || weapon.style === "claws") {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(weapon.style === "claws" ? 38 : 34, -2);
    ctx.stroke();
    if (weapon.style === "claws") {
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(34, 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFighter(f) {
  ctx.save();

  // Ground shadow
  const shadowScale = clamp(1 - (GROUND_Y - f.y) / 360, 0.35, 1);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 2, 34 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Scarf trail
  ctx.strokeStyle = f.scarfColor;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(f.x - f.facing * 6, f.y - 118 + (f.state === "crouch" ? 36 : 0));
  f.scarf.forEach((n) => ctx.lineTo(n.x, n.y));
  ctx.stroke();

  const bodyColor = f.flashTimer > 0 ? "#ffffff" : "#07070c";
  const dir = f.facing;
  const breath = Math.sin(bgTime * 4 + (f.isPlayer ? 0 : 1.5)) * 2.5;
  const crouchOff = f.state === "crouch" ? 36 : 0;

  let lean = 0;
  let headY = f.y - 134 + breath + crouchOff;
  let hipX = f.x;
  let hipY = f.y - 68 + crouchOff * 0.65;
  let shoulderX = f.x + dir * 4;
  let shoulderY = f.y - 112 + breath + crouchOff;

  if (f.state === "walk") {
    lean = 10 * dir;
    shoulderX += lean;
  } else if (f.state === "attack") {
    lean = (f.attackHigh ? 14 : 18) * dir;
    shoulderX += lean;
  } else if (f.state === "hitstun" || f.state === "stun") {
    lean = -16 * dir;
    shoulderX += lean;
  } else if (f.state === "ko") {
    ctx.translate(f.x, f.y - 14);
    ctx.rotate(-dir * Math.PI * 0.46);
    ctx.translate(-f.x, -(f.y - 14));
  } else if (f.state === "dash") {
    lean = 26 * dir;
    shoulderX += lean;
  }

  // Legs (articulated 2-segment martial arts stance)
  const swing = f.state === "walk" ? Math.sin(f.walkCycle) * 26 : 0;
  const kickExt = f.state === "attack" && (f.attackType === "kick" || f.attackType === "air_kick");
  const sweepExt = f.state === "attack" && f.attackType === "sweep";

  if (kickExt) {
    // Planted back leg (bent)
    drawLimb(hipX, hipY, hipX - dir * 10, f.y - 36, 15, bodyColor);
    drawLimb(hipX - dir * 10, f.y - 36, hipX - dir * 20, f.y - 4, 12, bodyColor);
    // Extended kicking leg
    const kTargetY = f.y - (f.attackType === "air_kick" ? 68 : 102);
    drawLimb(hipX, hipY, hipX + dir * 34, (hipY + kTargetY) * 0.5, 16, bodyColor);
    drawLimb(hipX + dir * 34, (hipY + kTargetY) * 0.5, hipX + dir * 74, kTargetY, 13, bodyColor);
  } else if (sweepExt) {
    drawLimb(hipX, hipY + 18, hipX - dir * 18, f.y - 24, 15, bodyColor);
    drawLimb(hipX - dir * 18, f.y - 24, hipX - dir * 26, f.y - 4, 12, bodyColor);
    drawLimb(hipX, hipY + 18, hipX + dir * 40, f.y - 14, 15, bodyColor);
    drawLimb(hipX + dir * 40, f.y - 14, hipX + dir * 78, f.y - 8, 12, bodyColor);
  } else if (!f.onGround) {
    // Flying tucked jump stance
    drawLimb(hipX, hipY, hipX - dir * 18, hipY + 22, 15, bodyColor);
    drawLimb(hipX - dir * 18, hipY + 22, hipX - dir * 28, hipY + 42, 12, bodyColor);
    drawLimb(hipX, hipY, hipX + dir * 24, hipY + 16, 15, bodyColor);
    drawLimb(hipX + dir * 24, hipY + 16, hipX + dir * 14, hipY + 42, 12, bodyColor);
  } else {
    // Wide Shadow Fight 2 fighting stance
    const backFootX = hipX - dir * (22 + swing * 0.8);
    const frontFootX = hipX + dir * (24 + swing * 0.8);
    const backKneeX = (hipX + backFootX) * 0.5 + dir * 6;
    const frontKneeX = (hipX + frontFootX) * 0.5 + dir * 10;
    const kneeY = hipY + (f.y - hipY) * 0.48;
    drawLimb(hipX, hipY, backKneeX, kneeY, 15, bodyColor);
    drawLimb(backKneeX, kneeY, backFootX, f.y - 3, 12, bodyColor);
    drawLimb(hipX, hipY, frontKneeX, kneeY, 15, bodyColor);
    drawLimb(frontKneeX, kneeY, frontFootX, f.y - 3, 12, bodyColor);
  }

  // Tapered SF2 torso (broad shoulders, narrow waist)
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(shoulderX - dir * 15, shoulderY - 4);
  ctx.lineTo(shoulderX + dir * 16, shoulderY - 4);
  ctx.lineTo(hipX + dir * 11, hipY + 4);
  ctx.lineTo(hipX - dir * 11, hipY + 4);
  ctx.closePath();
  ctx.fill();

  // Subtle shoulder rim
  ctx.strokeStyle = f.isPlayer ? "rgba(56,232,214,0.28)" : "rgba(255,92,92,0.25)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Articulated 2-segment arms & weapon
  let handX = shoulderX + dir * 32;
  let handY = shoulderY + 18;
  let elbowX = shoulderX + dir * 14;
  let elbowY = shoulderY + 26;
  let wAngle = dir === 1 ? -0.35 : Math.PI + 0.35;

  if (f.state === "block") {
    elbowX = shoulderX + dir * 18;
    elbowY = shoulderY + 14;
    handX = shoulderX + dir * 24;
    handY = shoulderY - 12;
    wAngle = dir === 1 ? -1.3 : Math.PI + 1.3;
  } else if (f.state === "attack" && f.attackType && f.attackType.includes("weapon")) {
    const p = 1 - f.stateTimer / Math.max(0.01, f.attackDur);
    handX = shoulderX + dir * (30 + Math.sin(p * Math.PI) * 48);
    handY = shoulderY + (f.attackLow ? 32 : f.attackHigh ? -16 : 6);
    elbowX = (shoulderX + handX) * 0.5;
    elbowY = (shoulderY + handY) * 0.5 + 8;
    wAngle = dir === 1 ? (-1.45 + p * 2.2) : (Math.PI + 1.45 - p * 2.2);
  }

  // Back guard arm
  drawLimb(shoulderX - dir * 6, shoulderY + 4, shoulderX - dir * 20, shoulderY + 20, 11, bodyColor);
  drawLimb(shoulderX - dir * 20, shoulderY + 20, shoulderX - dir * 4, shoulderY + 30, 9, bodyColor);
  // Front weapon arm
  drawLimb(shoulderX + dir * 4, shoulderY + 4, elbowX, elbowY, 12, bodyColor);
  drawLimb(elbowX, elbowY, handX, handY, 10, bodyColor);
  drawWeapon(handX, handY, wAngle, f.weapon, dir);

  // Head
  const headX = shoulderX + dir * 4;
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(headX, headY, 15.5, 0, Math.PI * 2);
  ctx.fill();

  // Equipped helm/hat silhouette
  drawHelmSilhouette(headX, headY, dir, f.helmId, bodyColor, f.eyeColor);

  // Subtle rim highlight so fighter pops on dark backgrounds
  ctx.strokeStyle = f.isPlayer ? "rgba(56, 232, 214, 0.35)" : "rgba(255, 92, 92, 0.32)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(headX, headY, 15.5, 0, Math.PI * 2);
  ctx.stroke();

  // Glowing eye
  ctx.fillStyle = f.eyeColor;
  ctx.beginPath();
  ctx.ellipse(headX + dir * 8, headY - 2, 4.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Enchant aura on ready magic
  if (f.magicCharge >= 100 && f.state !== "ko") {
    ctx.strokeStyle = f.magic.color;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.55 + Math.sin(bgTime * 10) * 0.25;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 78, 56, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function renderFight() {
  ctx.save();
  if (screenShake > 0) {
    ctx.translate(rand(-screenShake, screenShake), rand(-screenShake, screenShake));
    screenShake *= 0.84;
    if (screenShake < 0.4) screenShake = 0;
  }

  // Slash arcs
  slashArcs.forEach((s) => {
    const t = s.life / s.maxLife;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.facing, 1);
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = t * 0.85;
    ctx.lineWidth = s.style === "shadow" ? 18 * t : 11 * t;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, s.high ? -1.4 : -0.9, s.low ? 0.9 : 0.7);
    ctx.stroke();
    ctx.restore();
  });

  // Dash / Strike Afterimages (SF2 motion trails)
  afterimages.forEach((ai) => {
    const t = clamp(ai.life / ai.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = t * 0.55;
    ctx.fillStyle = ai.color;
    ctx.beginPath();
    ctx.ellipse(ai.x, ai.y - 78, 22, 60, ai.facing * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  if (player) drawFighter(player);
  if (enemy) drawFighter(enemy);

  // Impact Star Flashes on Hit
  hitFlashes.forEach((hf) => {
    const t = clamp(hf.life / hf.maxLife, 0, 1);
    ctx.save();
    ctx.translate(hf.x, hf.y);
    ctx.globalAlpha = t;
    ctx.fillStyle = hf.color;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ang = (k * Math.PI) / 4;
      const rad = k % 2 === 0 ? hf.r * (1.2 - t * 0.35) : hf.r * 0.24;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // Projectiles
  projectiles.forEach((p) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.kind === "ranged") {
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(14, 0);
        ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, p.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // Sparks
  particles.forEach((pt) => {
    ctx.save();
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Dark zone modifier
  if (activeFight?.challenge?.id === "dark" && player && enemy) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.84)";
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(player.x, player.y - 80, 160, 0, Math.PI * 2, true);
    ctx.arc(enemy.x, enemy.y - 80, 100, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    ctx.restore();
  }

  // Floating combat texts
  floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
    ctx.font = `900 ${ft.size}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#000";
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  ctx.restore();
}

function mainLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const theme = activeFight ? activeFight.act.theme : findById(ACTS, save.selectedAct).theme;
  renderBackground(theme, dt);

  if (screen === "fight" || screen === "result") {
    if (screen === "fight" && !isPaused) updateFight(dt);
    renderFight();
  }

  requestAnimationFrame(mainLoop);
}

// ======================================================
// HUB / ARMORY UI
// ======================================================
function openHub() {
  screen = "hub";
  isPaused = false;
  activeFight = null;
  $("titleScreen").classList.add("hidden");
  $("fightHud").classList.add("hidden");
  $("practiceBar").classList.add("hidden");
  $("pauseModal").classList.add("hidden");
  $("resultModal").classList.add("hidden");
  $("hubScreen").classList.remove("hidden");
  renderHub();
}

function togglePause(forceState) {
  if (screen !== "fight") return;
  isPaused = typeof forceState === "boolean" ? forceState : !isPaused;
  $("pauseModal").classList.toggle("hidden", !isPaused);
  if (isPaused) {
    keys = {};
    if (typeof resetJoystick === "function") resetJoystick();
    document.querySelectorAll(".tc-btn.active").forEach((b) => b.classList.remove("active"));
  }
}

function renderHub() {
  const act = findById(ACTS, save.selectedAct);
  const prog = save.actProgress[act.id];
  $("hubActTitle").textContent = `Акт ${act.id} — ${act.name}${save.interlude ? " (ИНТЕРЛЮДИЯ)" : ""}`;
  $("statLevel").textContent = save.level;
  $("statXpBar").style.width = `${clamp((save.xp / xpForLevel(save.level)) * 100, 0, 100)}%`;
  $("statCoins").textContent = save.coins;
  $("statShards").textContent = save.shards;

  // Acts strip
  $("actsStrip").innerHTML = ACTS.map((a) => {
    const locked = a.id > save.unlockedAct;
    const ap = save.actProgress[a.id];
    const active = a.id === save.selectedAct;
    const bgFile = ACT_BG_FILES[a.theme];
    const bgStyle = bgFile ? `style="background-image: linear-gradient(rgba(10,10,16,0.58), rgba(10,10,16,0.84)), url('${bgFile}')"` : "";
    return `
      <div class="act-chip ${active ? "active" : ""} ${locked ? "locked" : ""} ${ap.bossBeaten ? "beaten" : ""}" data-act="${a.id}" ${bgStyle}>
        <div class="ac-num">АКТ ${a.id}</div>
        <div class="ac-name">${a.name.split(" ")[0]}</div>
        <div class="ac-status">${locked ? ICON_LOCK : ap.bossBeaten ? `${ICON_CROWN} ПРОЙДЕН` : `${ap.guards}/3 страж.`}</div>
      </div>`;
  }).join("");

  document.querySelectorAll(".act-chip").forEach((el) => {
    el.addEventListener("click", () => {
      const id = Number(el.dataset.act);
      if (id > save.unlockedAct) return;
      save.selectedAct = id;
      initAmbient(findById(ACTS, id).theme);
      persistSave();
      renderHub();
    });
  });

  // Act detail
  $("actKicker").textContent = `АКТ ${act.id}${save.interlude ? " • ИНТЕРЛЮДИЯ" : ""}`;
  $("actBossTitle").textContent = act.boss.name;
  $("actDesc").textContent = act.desc;
  const heroBg = ACT_BG_FILES[act.theme];
  if (heroBg) {
    $("actHero").style.backgroundImage = `linear-gradient(105deg, rgba(12,10,18,0.86) 0%, rgba(12,10,18,0.42) 100%), url('${heroBg}')`;
  }
  const totalDone = prog.tournament + prog.guards + prog.challenges + (prog.bossBeaten ? 1 : 0);
  $("actProgressBadge").textContent = `Прогресс акта: ${totalDone} / 13`;

  $("progTournament").textContent = `${prog.tournament} / 6`;
  $("progGuards").textContent = `${prog.guards} / ${act.guards.length}`;
  const nextGuard = act.guards[Math.min(act.guards.length - 1, prog.guards)];
  $("guardNextName").textContent = prog.guards >= act.guards.length ? "Все стражи побеждены" : nextGuard.name;
  $("btnPlayGuard").textContent = prog.guards >= act.guards.length ? "Реванш" : "Вызов";

  $("progSurvival").textContent = `Рекорд: ${prog.survivalBest}`;

  const ch = CHALLENGE_POOL[prog.challenges % CHALLENGE_POOL.length];
  $("progChallenge").textContent = `${prog.challenges} / 3`;
  $("challengeTitle").textContent = ch.title;
  $("challengeDesc").textContent = ch.desc;

  $("bossBannerName").textContent = act.boss.name;
  const bossUnlocked = prog.guards >= act.guards.length || prog.bossBeaten;
  $("bossBannerReq").textContent = bossUnlocked
    ? (prog.bossBeaten ? "Босс побеждён! Можно сразиться снова за награду." : "Путь открыт! Готовься к битве.")
    : `Победи телохранителей (${prog.guards}/${act.guards.length}), чтобы открыть бой`;
  $("btnPlayBoss").disabled = !bossUnlocked;

  renderArmory();
}

function getSlotMeta(slot) {
  if (slot === "weapon") return { list: WEAPONS, owned: save.ownedWeapons, key: "weapon" };
  if (slot === "armor") return { list: ARMORS, owned: save.ownedArmors, key: "armor" };
  if (slot === "helm") return { list: HELMS, owned: save.ownedHelms, key: "helm" };
  if (slot === "ranged") return { list: RANGED, owned: save.ownedRanged, key: "ranged" };
  return { list: MAGICS, owned: save.ownedMagics, key: "magic" };
}

function renderPracticeBar() {
  const wWrap = $("practiceWeapons");
  const mWrap = $("practiceMagics");
  if (!wWrap || !activeFight) return;

  wWrap.innerHTML = WEAPONS.map((w) => {
    const active = w.id === activeFight.testWeaponId;
    return `<button class="pw-chip ${active ? "active" : ""}" data-wid="${w.id}" title="${w.name}"><img src="assets/weapons/${w.id}.svg" alt="${w.name}" /></button>`;
  }).join("");
  wWrap.querySelectorAll(".pw-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wid = btn.dataset.wid;
      const w = findById(WEAPONS, wid);
      activeFight.testWeaponId = wid;
      if (player) {
        player.weapon = w;
        player.atk = Math.round(w.dmg * (1 + getUpgradeLevel(w.id) * 0.16) + (save.level - 1) * 2.2);
        player.crit = clamp(w.crit + (save.weaponEnchant === "precision" ? 0.18 : 0), 0.05, 0.65);
        addFloatText(player.x, player.y - 160, w.name.toUpperCase(), w.color || "#fff", 16);
      }
      sfx.playSwing(1.2);
      renderPracticeBar();
    });
  });

  if (mWrap) {
    mWrap.innerHTML = MAGICS.map((m) => {
      const active = m.id === activeFight.testMagicId;
      return `<button class="pw-chip magic-chip ${active ? "active" : ""}" data-mid="${m.id}" title="Магия: ${m.name}"><img src="assets/gear/${m.id}.svg" alt="${m.name}" /></button>`;
    }).join("");
    mWrap.querySelectorAll(".pw-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.mid;
        const m = findById(MAGICS, mid);
        activeFight.testMagicId = mid;
        if (player) {
          player.magic = m;
          player.magicDmg = Math.round(m.dmg * (1 + getUpgradeLevel(m.id) * 0.18));
          player.magicCharge = 100;
          addFloatText(player.x, player.y - 165, `МАГИЯ: ${m.name.toUpperCase()}`, m.color || "#c084fc", 15);
        }
        sfx.playMagic();
        renderPracticeBar();
      });
    });
  }
}

function getItemThumbPath(slot, itemId) {
  return slot === "weapon" ? `assets/weapons/${itemId}.svg` : `assets/gear/${itemId}.svg`;
}

function renderArmory() {
  const stats = computePlayerStats();
  const preview = $("csWeaponImg");
  if (preview) {
    preview.src = `assets/weapons/${stats.weapon.id}.svg`;
    preview.alt = stats.weapon.name;
  }
  $("csHp").textContent = stats.maxHp;
  $("csAtk").textContent = stats.atk;
  $("csDef").textContent = `${Math.round(stats.def * 100)}%`;
  $("csCrit").textContent = `${Math.round(stats.crit * 100)}%`;
  const enc = ENCHANTMENTS.find((e) => e.id === stats.enchant);
  $("csEnchant").textContent = enc ? enc.name : "Нет";
  $("csEnchant").style.color = enc ? enc.color : "var(--muted)";
  $("btnEnchant").disabled = save.shards < 15;

  const { list, owned, key } = getSlotMeta(currentSlot);
  const equippedId = save.equipped[key];

  $("gearList").innerHTML = list.map((item) => {
    const isOwned = owned.includes(item.id);
    const isEq = equippedId === item.id;
    const upLvl = getUpgradeLevel(item.id);
    const upCost = getUpgradeCost(item.cost, upLvl);
    const lockedByAct = item.act > save.unlockedAct;

    let statText = "";
    if (currentSlot === "weapon") statText = `Атака: ${Math.round(item.dmg * (1 + upLvl * 0.16))} • Дистанция: ${item.range} • Скорость: ${Math.round(item.speed * 100)}%`;
    else if (currentSlot === "armor") statText = `ХП: +${Math.round(item.hp * (1 + upLvl * 0.15))} • Защита: ${Math.round((item.def + upLvl * 0.015) * 100)}%`;
    else if (currentSlot === "helm") statText = `ХП: +${Math.round(item.hp * (1 + upLvl * 0.14))} • Защита головы: ${Math.round((item.headDef + upLvl * 0.015) * 100)}%`;
    else if (currentSlot === "ranged") statText = `Урон: ${Math.round(item.dmg * (1 + upLvl * 0.16))} • Перезарядка: ${item.cooldown}с`;
    else statText = `Урон: ${Math.round(item.dmg * (1 + upLvl * 0.18))} • ${item.desc}`;

    const thumbHtml = `<img class="gi-thumb" src="${getItemThumbPath(currentSlot, item.id)}" alt="${item.name}" loading="lazy" />`;

    return `
      <div class="gear-item ${isEq ? "equipped" : ""}">
        ${thumbHtml}
        <div class="gi-info">
          <h4>${item.name} ${upLvl > 0 ? `<span class="gi-lvl">+${upLvl}</span>` : ""} ${lockedByAct ? `<span class="gi-lvl">Акт ${item.act}</span>` : ""}</h4>
          <div class="gi-stats">${statText}</div>
        </div>
        <div class="gi-actions">
          ${(currentSlot === "weapon" || currentSlot === "magic") ? `<button class="btn ${currentSlot === "magic" ? "btn-purple" : "btn-teal"} btn-sm js-test" data-slot="${currentSlot}" data-id="${item.id}">Тест</button>` : ""}
          ${(currentSlot === "weapon" || currentSlot === "magic") && !isOwned ? `
            <button class="btn btn-gold btn-sm js-select-free" data-slot="${currentSlot}" data-id="${item.id}">Выбрать</button>
          ` : ""}
          ${isOwned ? `
            <button class="btn btn-gold btn-sm js-upg" data-id="${item.id}" data-cost="${upCost}" ${save.coins < upCost ? "disabled" : ""}>▲ ${upCost}</button>
            <button class="btn ${isEq ? "btn-teal" : "btn-ghost"} btn-sm js-eq" data-id="${item.id}" ${isEq ? "disabled" : ""}>${isEq ? "Надето" : "Надеть"}</button>
          ` : `
            <button class="btn btn-primary btn-sm js-buy" data-id="${item.id}" ${lockedByAct || save.coins < item.cost ? "disabled" : ""}>${lockedByAct ? `Акт ${item.act}` : `Купить ${item.cost}`}</button>
          `}
        </div>
      </div>`;
  }).join("");

  document.querySelectorAll(".js-buy").forEach((b) => {
    b.addEventListener("click", () => {
      const item = findById(list, b.dataset.id);
      if (save.coins < item.cost || owned.includes(item.id)) return;
      save.coins -= item.cost;
      owned.push(item.id);
      save.equipped[key] = item.id;
      sfx.playBuy();
      persistSave();
      renderHub();
    });
  });

  document.querySelectorAll(".js-eq").forEach((b) => {
    b.addEventListener("click", () => {
      save.equipped[key] = b.dataset.id;
      sfx.playBuy();
      persistSave();
      renderHub();
    });
  });

  document.querySelectorAll(".js-select-free").forEach((b) => {
    b.addEventListener("click", () => {
      const id = b.dataset.id;
      if (b.dataset.slot === "magic") {
        if (!save.ownedMagics.includes(id)) save.ownedMagics.push(id);
        save.equipped.magic = id;
      } else {
        if (!save.ownedWeapons.includes(id)) save.ownedWeapons.push(id);
        save.equipped.weapon = id;
      }
      sfx.playBuy();
      persistSave();
      renderHub();
    });
  });

  document.querySelectorAll(".js-test").forEach((b) => {
    b.addEventListener("click", () => {
      if (b.dataset.slot === "magic") {
        startFight("practice", { testWeaponId: save.equipped.weapon, testMagicId: b.dataset.id });
        if (player) player.magicCharge = 100;
      } else {
        startFight("practice", { testWeaponId: b.dataset.id, testMagicId: save.equipped.magic });
      }
    });
  });

  document.querySelectorAll(".js-upg").forEach((b) => {
    b.addEventListener("click", () => {
      const cost = Number(b.dataset.cost);
      if (save.coins < cost) return;
      save.coins -= cost;
      save.upgrades[b.dataset.id] = getUpgradeLevel(b.dataset.id) + 1;
      sfx.playBuy();
      persistSave();
      renderHub();
    });
  });
}

// ======================================================
// EVENT WIRING
// ======================================================
$("btnStart").addEventListener("click", () => {
  sfx.ensure();
  openHub();
});

$("btnReset").addEventListener("click", () => {
  if (!confirm("Сбросить весь прогресс и начать заново?")) return;
  save = createDefaultSave();
  persistSave();
  initAmbient("rain");
  openHub();
});

$("btnPlayTournament").addEventListener("click", () => startFight("tournament"));
$("btnPlayGuard").addEventListener("click", () => startFight("guard"));
$("btnPlaySurvival").addEventListener("click", () => startFight("survival", { wave: 1 }));
$("btnPlayChallenge").addEventListener("click", () => startFight("challenge"));
$("btnPlayBoss").addEventListener("click", () => startFight("boss"));

$("btnResHub").addEventListener("click", () => openHub());
$("btnPause").addEventListener("click", () => togglePause(true));
$("btnPauseResume").addEventListener("click", () => togglePause(false));
$("btnPauseExit").addEventListener("click", () => openHub());
$("btnPracticeDone").addEventListener("click", () => {
  if (activeFight) {
    if (activeFight.testWeaponId) {
      if (!save.ownedWeapons.includes(activeFight.testWeaponId)) {
        save.ownedWeapons.push(activeFight.testWeaponId);
      }
      save.equipped.weapon = activeFight.testWeaponId;
    }
    if (activeFight.testMagicId) {
      if (!save.ownedMagics.includes(activeFight.testMagicId)) {
        save.ownedMagics.push(activeFight.testMagicId);
      }
      save.equipped.magic = activeFight.testMagicId;
    }
    persistSave();
  }
  openHub();
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
  const armBtn = document.querySelector('.tab-btn[data-tab="armory"]');
  if (armBtn) armBtn.classList.add("active");
  $("tab-armory").classList.add("active");
  renderArmory();
});
$("btnTestEquipped").addEventListener("click", () => {
  startFight("practice", { testWeaponId: save.equipped.weapon });
});

function syncMuteIcon() {
  const icon = sfx.muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
  $("btnMute").innerHTML = icon;
  $("btnHubMute").innerHTML = icon;
}
$("btnMute").addEventListener("click", () => { sfx.toggleMute(); syncMuteIcon(); });
$("btnHubMute").addEventListener("click", () => { sfx.toggleMute(); syncMuteIcon(); });

$("btnEnchant").addEventListener("click", () => {
  if (save.shards < 15) return;
  save.shards -= 15;
  const pick = ENCHANTMENTS[Math.floor(Math.random() * ENCHANTMENTS.length)];
  save.weaponEnchant = pick.id;
  sfx.playMagic();
  persistSave();
  renderHub();
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $("tab-" + btn.dataset.tab).classList.add("active");
  });
});

document.querySelectorAll(".slot-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".slot-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentSlot = btn.dataset.slot;
    renderArmory();
  });
});

// ======================================================
// MOBILE LANDSCAPE & TOUCH CONTROLS
// ======================================================
const isCoarsePointer = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
let touchEnabled = isCoarsePointer || ("ontouchstart" in window && navigator.maxTouchPoints > 0);

function syncTouchControlsVisibility() {
  const tc = $("touchControls");
  if (!tc) return;
  tc.classList.toggle("hidden", !touchEnabled);
  const hint = document.querySelector(".hud-bottom-hint");
  if (hint) hint.style.display = touchEnabled ? "none" : "";
}

syncTouchControlsVisibility();

$("btnTouchToggle").addEventListener("click", () => {
  touchEnabled = !touchEnabled;
  syncTouchControlsVisibility();
});

$("btnFullscreen").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      if (window.screen && window.screen.orientation && window.screen.orientation.lock) {
        await window.screen.orientation.lock("landscape").catch(() => {});
      }
    } else {
      await document.exitFullscreen();
    }
  } catch {}
});

$("btnDismissRotate").addEventListener("click", () => {
  $("rotateOverlay").classList.add("dismissed");
});

const DIR_KEY_MAP = {
  left: "KeyA",
  right: "KeyD",
  up: "KeyW",
  down: "KeyS"
};

const ACTION_KEY_MAP = {
  weapon: "KeyJ",
  kick: "KeyK",
  ranged: "KeyL",
  magic: "KeyU",
  dash: "ShiftLeft"
};

// Virtual Thumb Joystick (smooth 360° drag for mobile)
const joystickEl = $("touchJoystick");
const joyKnobEl = $("touchJoyKnob");
let joyPointerId = null;

function setJoyDirections(dx, dy, maxR) {
  const dead = maxR * 0.24;
  keys["KeyA"] = dx < -dead;
  keys["KeyD"] = dx > dead;
  keys["KeyW"] = dy < -maxR * 0.42;
  keys["KeyS"] = dy > maxR * 0.42;
}

function resetJoystick() {
  joyPointerId = null;
  if (joystickEl) joystickEl.classList.remove("active");
  if (joyKnobEl) joyKnobEl.style.transform = "translate(0px, 0px)";
  keys["KeyA"] = false;
  keys["KeyD"] = false;
  keys["KeyW"] = false;
  keys["KeyS"] = false;
}

function updateJoystickFromEvent(e) {
  if (!joystickEl || !joyKnobEl) return;
  const rect = joystickEl.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxR = rect.width * 0.34;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyKnobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  setJoyDirections(dx, dy, maxR);
}

if (joystickEl) {
  joystickEl.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sfx.ensure();
    joyPointerId = e.pointerId;
    joystickEl.classList.add("active");
    if (joystickEl.setPointerCapture) {
      try { joystickEl.setPointerCapture(e.pointerId); } catch {}
    }
    updateJoystickFromEvent(e);
  });
  joystickEl.addEventListener("pointermove", (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoystickFromEvent(e);
  });
  const endJoy = (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    resetJoystick();
  };
  joystickEl.addEventListener("pointerup", endJoy);
  joystickEl.addEventListener("pointercancel", endJoy);
  joystickEl.addEventListener("lostpointercapture", endJoy);
}

document.querySelectorAll(".tc-actions .tc-btn").forEach((btn) => {
  const keyCode = ACTION_KEY_MAP[btn.dataset.action];
  const press = (e) => {
    e.preventDefault();
    sfx.ensure();
    btn.classList.add("active");
    if (screen === "fight" && activeFight && activeFight.phase === "fighting") {
      handlePlayerActionKey(keyCode);
    }
  };
  const release = (e) => {
    e.preventDefault();
    btn.classList.remove("active");
  };
  btn.addEventListener("pointerdown", press);
  btn.addEventListener("pointerup", release);
  btn.addEventListener("pointercancel", release);
});

// Auto-enable touch controls on first real touch
window.addEventListener("touchstart", () => {
  if (!touchEnabled) {
    touchEnabled = true;
    syncTouchControlsVisibility();
  }
}, { once: true, passive: true });

// Clear stuck directional keys if window loses focus
window.addEventListener("blur", () => {
  keys = {};
  document.querySelectorAll(".tc-btn.active").forEach((b) => b.classList.remove("active"));
});

requestAnimationFrame(mainLoop);
