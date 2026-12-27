// ASH & SHADOW — Game Data (7 Acts, Bosses, Gear, Challenges, Enchantments)

const ENCHANTMENTS = [
  { id: "bleed", name: "Кровотечение", color: "#ff4b5c", desc: "Шанс вызвать потерю крови на 3 сек" },
  { id: "lifesteal", name: "Вампиризм", color: "#e85dff", desc: "Восстанавливает 25% от нанесённого урона" },
  { id: "stun", name: "Оглушение", color: "#ffd24d", desc: "Шанс оглушить врага на 0.8 сек" },
  { id: "precision", name: "Точность", color: "#5ce1e6", desc: "+18% к шансу критического удара" },
  { id: "frost", name: "Обморожение", color: "#7cc8ff", desc: "Замедляет врага после попадания" }
];

const WEAPONS = [
  { id: "fists", name: "Обмотки (Кулаки)", style: "fists", cost: 0, act: 1, dmg: 12, range: 74, speed: 1.18, crit: 0.10, color: "#f5f5f5", desc: "Быстрые удары вблизи" },
  { id: "daggers", name: "Парные кинжалы", style: "daggers", cost: 120, act: 1, dmg: 16, range: 86, speed: 1.28, crit: 0.16, color: "#c7d2fe", desc: "Молниеносная серия разрезов" },
  { id: "katana", name: "Катана Рассвета", style: "katana", cost: 280, act: 1, dmg: 22, range: 118, speed: 1.05, crit: 0.15, color: "#fde68a", desc: "Сбалансированный длинный клинок" },
  { id: "naginata", name: "Нагината Осы", style: "naginata", cost: 520, act: 2, dmg: 29, range: 152, speed: 0.90, crit: 0.14, color: "#86efac", desc: "Огромная дистанция удара" },
  { id: "hammer", name: "Молот Кузни", style: "hammer", cost: 850, act: 3, dmg: 42, range: 116, speed: 0.72, crit: 0.22, color: "#fdba74", desc: "Тяжёлый сокрушительный удар" },
  { id: "ice_katana", name: "Клинок Юки", style: "katana", cost: 1250, act: 4, dmg: 46, range: 126, speed: 1.10, crit: 0.18, color: "#7dd3fc", desc: "Холодная ярость с высокой скоростью" },
  { id: "nunchaku", name: "Нунчаки Шторма", style: "daggers", cost: 1750, act: 5, dmg: 52, range: 108, speed: 1.32, crit: 0.20, color: "#d8b4fe", desc: "Шквал быстрых ударов молнией" },
  { id: "claws", name: "Кровавые когти", style: "claws", cost: 2350, act: 6, dmg: 60, range: 98, speed: 1.24, crit: 0.24, color: "#fb7185", desc: "Разрывающие атаки с критами" },
  { id: "shadow_blade", name: "Теневой клинок", style: "shadow", cost: 3200, act: 7, dmg: 76, range: 138, speed: 1.18, crit: 0.28, color: "#f43f5e", desc: "Легендарное оружие Разлома" }
];

const ARMORS = [
  { id: "cloth", name: "Ткань ученика", cost: 0, act: 1, hp: 120, def: 0.04, desc: "Лёгкая одежда додзё" },
  { id: "leather", name: "Куртка дозора", cost: 140, act: 1, hp: 155, def: 0.10, desc: "Усилена кожаными пластинами" },
  { id: "bamboo", name: "Бамбуковый доспех", cost: 400, act: 2, hp: 205, def: 0.16, desc: "Защита от быстрых ударов" },
  { id: "iron", name: "Пластины кузнеца", cost: 780, act: 3, hp: 270, def: 0.23, desc: "Крепкая сталь из горна" },
  { id: "frost_robe", name: "Мантия Льда", cost: 1200, act: 4, hp: 335, def: 0.28, desc: "Закалена в вечной мерзлоте" },
  { id: "storm_mail", name: "Кольчуга Грозы", cost: 1700, act: 5, hp: 410, def: 0.33, desc: "Отражает часть урона молнией" },
  { id: "blood_plate", name: "Броня Змея", cost: 2300, act: 6, hp: 500, def: 0.38, desc: "Выкована в катакомбах" },
  { id: "void_armor", name: "Доспех Тени", cost: 3100, act: 7, hp: 620, def: 0.44, desc: "Слит из самой пустоты" }
];

const HELMS = [
  { id: "band", name: "Повязка", cost: 0, act: 1, hp: 10, headDef: 0.05 },
  { id: "straw", name: "Шляпа ронина", cost: 110, act: 1, hp: 24, headDef: 0.14 },
  { id: "mask", name: "Маска ветра", cost: 360, act: 2, hp: 45, headDef: 0.22 },
  { id: "iron_helm", name: "Шлем кузнеца", cost: 720, act: 3, hp: 72, headDef: 0.30 },
  { id: "ice_crown", name: "Корона Юки", cost: 1150, act: 4, hp: 105, headDef: 0.36 },
  { id: "shadow_kabuto", name: "Кабуто Тени", cost: 2200, act: 6, hp: 165, headDef: 0.46 }
];

const RANGED = [
  { id: "shuriken", name: "Сюрикены", cost: 0, act: 1, dmg: 14, speed: 690, cooldown: 3.4, color: "#e5e7eb" },
  { id: "kunai", name: "Кунаи", cost: 260, act: 2, dmg: 24, speed: 780, cooldown: 3.0, color: "#a7f3d0" },
  { id: "axes", name: "Метательные топорики", cost: 760, act: 3, dmg: 38, speed: 660, cooldown: 3.2, color: "#fdba74" },
  { id: "needles", name: "Иглы молнии", cost: 1600, act: 5, dmg: 52, speed: 880, cooldown: 2.5, color: "#e9d5ff" },
  { id: "void_star", name: "Звезда Разлома", cost: 2700, act: 7, dmg: 74, speed: 940, cooldown: 2.2, color: "#fda4af" }
];

const MAGICS = [
  { id: "fireball", name: "Огненный шар", cost: 0, act: 1, dmg: 34, color: "#ff6b35", desc: "Мощный сгусток пламени" },
  { id: "lightning", name: "Удар молнии", cost: 480, act: 2, dmg: 56, color: "#c084fc", desc: "Бьёт прямо по врагу сверху" },
  { id: "frost_wave", name: "Ледяная волна", cost: 1050, act: 4, dmg: 76, color: "#38bdf8", desc: "Урон и сильное замедление" },
  { id: "shadow_burst", name: "Взрыв Тени", cost: 2100, act: 6, dmg: 112, color: "#f43f5e", desc: "Всесокрушающая волна пустоты" }
];

const CHALLENGE_POOL = [
  { id: "lava", title: "Пол горит", desc: "Каждые 2 сек стояние на земле отнимает ХП — двигайся и прыгай!" },
  { id: "dark", title: "Тёмная зона", desc: "Почти полная тьма — видно только силуэты рядом и искры ударов." },
  { id: "fragile", title: "Хрупкий", desc: "Повышенный урон у обоих бойцов — одно комбо решает раунд!" },
  { id: "bare", title: "Без оружия", desc: "Оба бойца сражаются голыми кулаками." },
  { id: "vamp", title: "Вампир", desc: "Враг лечится от каждого попадания по тебе!" }
];

const ACTS = [
  {
    id: 1,
    name: "Ночная деревня",
    theme: "rain",
    accent: "#ef4444",
    eyeColor: "#ff5c5c",
    boss: { name: "Куро (Ворон)", weapon: "daggers", magic: "fireball", hp: 175, atk: 15, ai: 0.45 },
    desc: "Дождливая деревня и тёмные крыши. Остерегайся быстрых кинжалов и рывков за спину.",
    guards: [
      { name: "Серый Ученик", weapon: "fists", hp: 115, atk: 11, ai: 0.30 },
      { name: "Тихий Клинок", weapon: "daggers", hp: 135, atk: 13, ai: 0.38 },
      { name: "Страж Ворот", weapon: "katana", hp: 155, atk: 14, ai: 0.42 }
    ]
  },
  {
    id: 2,
    name: "Бамбуковый лес",
    theme: "bamboo",
    accent: "#22c55e",
    eyeColor: "#4ade80",
    boss: { name: "Рёко (Оса)", weapon: "naginata", magic: "lightning", hp: 265, atk: 22, ai: 0.54 },
    desc: "Туманный лес, где каждый шаг слышен. Длинная нагината не даст подойти легко.",
    guards: [
      { name: "Шёпот Листвы", weapon: "daggers", hp: 185, atk: 17, ai: 0.44 },
      { name: "Охотник Ветра", weapon: "katana", hp: 215, atk: 19, ai: 0.48 },
      { name: "Копьё Тумана", weapon: "naginata", hp: 240, atk: 21, ai: 0.52 }
    ]
  },
  {
    id: 3,
    name: "Горящая кузня",
    theme: "forge",
    accent: "#f97316",
    eyeColor: "#fb923c",
    boss: { name: "Тэцу (Молот)", weapon: "hammer", magic: "fireball", hp: 380, atk: 31, ai: 0.60 },
    desc: "Пылающий горн и искры в воздухе. Молот Тэцу пробивает блок и сносит пол-лица.",
    guards: [
      { name: "Угольный Боец", weapon: "fists", hp: 270, atk: 24, ai: 0.50 },
      { name: "Молотобоец", weapon: "hammer", hp: 310, atk: 27, ai: 0.54 },
      { name: "Мастер Пепла", weapon: "katana", hp: 340, atk: 29, ai: 0.58 }
    ]
  },
  {
    id: 4,
    name: "Замёрзший храм",
    theme: "ice",
    accent: "#38bdf8",
    eyeColor: "#7dd3fc",
    boss: { name: "Юки (Лёд)", weapon: "ice_katana", magic: "frost_wave", hp: 495, atk: 39, ai: 0.67 },
    desc: "Храм вечного снега. Юки замораживает движения и атакует с ледяной точностью.",
    guards: [
      { name: "Иней", weapon: "daggers", hp: 365, atk: 32, ai: 0.58 },
      { name: "Ледяной Страж", weapon: "naginata", hp: 410, atk: 35, ai: 0.62 },
      { name: "Холодный Клинок", weapon: "ice_katana", hp: 455, atk: 37, ai: 0.65 }
    ]
  },
  {
    id: 5,
    name: "Крыши в грозу",
    theme: "storm",
    accent: "#a855f7",
    eyeColor: "#c084fc",
    boss: { name: "Кадзэ (Шторм)", weapon: "nunchaku", magic: "lightning", hp: 620, atk: 47, ai: 0.74 },
    desc: "Молнии рассекают небо. Бешеная скорость и бесконечные серии ударов.",
    guards: [
      { name: "Искра", weapon: "daggers", hp: 470, atk: 40, ai: 0.66 },
      { name: "Гром", weapon: "hammer", hp: 525, atk: 43, ai: 0.68 },
      { name: "Вихрь", weapon: "nunchaku", hp: 575, atk: 45, ai: 0.72 }
    ]
  },
  {
    id: 6,
    name: "Катакомбы Змея",
    theme: "catacomb",
    accent: "#f43f5e",
    eyeColor: "#fb7185",
    boss: { name: "Ораку (Змей)", weapon: "claws", magic: "shadow_burst", hp: 780, atk: 56, ai: 0.80 },
    desc: "Подземелье, где стены впитывают кровь. Каждый пропущенный удар лечит врага.",
    guards: [
      { name: "Клык", weapon: "claws", hp: 600, atk: 49, ai: 0.74 },
      { name: "Тёмный Жрец", weapon: "naginata", hp: 670, atk: 52, ai: 0.76 },
      { name: "Алый Страж", weapon: "claws", hp: 730, atk: 55, ai: 0.78 }
    ]
  },
  {
    id: 7,
    name: "Разлом Тени",
    theme: "void",
    accent: "#f43f5e",
    eyeColor: "#f43f5e",
    boss: { name: "Асура (Тень)", weapon: "shadow_blade", magic: "shadow_burst", hp: 980, atk: 68, ai: 0.88 },
    desc: "Финальная битва за пределами времени. Победи самого Повелителя Тени!",
    guards: [
      { name: "Эхо Куро", weapon: "daggers", hp: 760, atk: 59, ai: 0.80 },
      { name: "Эхо Тэцу", weapon: "hammer", hp: 840, atk: 63, ai: 0.82 },
      { name: "Эхо Асуры", weapon: "shadow_blade", hp: 910, atk: 66, ai: 0.85 }
    ]
  }
];
