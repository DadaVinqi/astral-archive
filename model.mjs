export const TIERS = [
  { id: 'common', nameEn: 'Glimmer', name: '微光', color: '#91b9c4', weight: .62, dust: 3 },
  { id: 'uncommon', nameEn: 'Curious', name: '奇异', color: '#6ddac3', weight: .27, dust: 8 },
  { id: 'rare', nameEn: 'Rare', name: '稀有', color: '#7aabff', weight: .09, dust: 25 },
  { id: 'epic', nameEn: 'Epic', name: '史诗', color: '#b99aff', weight: .018, dust: 90 },
  { id: 'legend', nameEn: 'Legendary', name: '传说', color: '#efc279', weight: .0019, dust: 400 },
  { id: 'mythic', nameEn: 'Mythic', name: '神话', color: '#f39bbb', weight: .0000999999, dust: 1800 },
  { id: 'origin', nameEn: 'Unique', name: '唯一', color: '#fff0bb', weight: .0000000001, dust: 100000 },
];

export const CARDS = [
  { id: 'dust', name: '星尘来信', en: 'A LETTER FROM DUST', tier: 0, art: 'dust', lore: '很久以前，一颗恒星把它的故事寄给了你。', loreEn: 'Long ago, a star mailed its story to you.' },
  { id: 'moon', name: '静海之月', en: 'THE SILENT MOON', tier: 0, art: 'moon', lore: '月亮没有背面，只有尚未抵达的海岸。', loreEn: 'The moon has no far side, only shores not yet reached.' },
  { id: 'comet', name: '迷途彗星', en: 'WANDERING COMET', tier: 0, art: 'comet', lore: '它走过一万条轨道，只为寻找一次相遇。', loreEn: 'It crossed ten thousand orbits just to find one encounter.' },
  { id: 'seed', name: '星云种子', en: 'NEBULA SEED', tier: 0, art: 'seed', lore: '把一整个春天，藏在宇宙的口袋里。', loreEn: 'A whole spring, tucked into the pocket of the universe.' },
  { id: 'ring', name: '土星回声', en: 'SATURN ECHO', tier: 1, art: 'ring', lore: '那些围绕着你的，总有一天会成为光环。', loreEn: 'Whatever circles around you will one day become a halo.' },
  { id: 'signal', name: '远方信号', en: 'DISTANT SIGNAL', tier: 1, art: 'signal', lore: '在寂静中等了很久，终于听见一声你好。', loreEn: 'After a long wait in the silence, at last: hello.' },
  { id: 'tide', name: '引力潮汐', en: 'GRAVITY TIDE', tier: 1, art: 'tide', lore: '看不见的牵引，也能让两颗星缓缓靠近。', loreEn: 'Unseen pulls can draw two stars slowly together.' },
  { id: 'blue', name: '蓝色巨星', en: 'BLUE GIANT', tier: 2, art: 'sun', lore: '它燃烧的那一刻，黑夜第一次有了颜色。', loreEn: 'The moment it ignited, night had color for the first time.' },
  { id: 'gate', name: '折跃之门', en: 'THE FOLD GATE', tier: 2, art: 'gate', lore: '跨过这道门，距离从此失去意义。', loreEn: 'Step through this gate and distance loses all meaning.' },
  { id: 'garden', name: '悬浮花园', en: 'ORBITAL GARDEN', tier: 2, art: 'garden', lore: '失重的花朵，会朝每一个方向盛开。', loreEn: 'Weightless flowers bloom in every direction at once.' },
  { id: 'eclipse', name: '永夜日蚀', en: 'ETERNAL ECLIPSE', tier: 3, art: 'eclipse', lore: '光与影的交界处，藏着时间的秘密。', loreEn: 'Where light meets shadow, time keeps its secrets.' },
  { id: 'whale', name: '银河之鲸', en: 'CELESTIAL WHALE', tier: 3, art: 'whale', lore: '它每一次呼吸，都会诞生一片新的星海。', loreEn: 'With every breath, it gives birth to a new sea of stars.' },
  { id: 'crown', name: '群星王冠', en: 'CROWN OF STARS', tier: 4, art: 'crown', lore: '无需统治宇宙，能被群星记住就已足够。', loreEn: 'No need to rule the cosmos; being remembered by the stars is enough.' },
  { id: 'hourglass', name: '时间之外', en: 'BEYOND TIME', tier: 5, art: 'hourglass', lore: '所有未曾发生的相遇，在这里同时开始。', loreEn: 'Every meeting that never happened begins here, all at once.' },
  { id: 'origin', name: '第一束光', en: 'THE FIRST LIGHT', tier: 6, art: 'origin', lore: '百亿次可能里，你遇见了宇宙的第一次心跳。', loreEn: 'Among ten billion chances, you met the first heartbeat of the universe.' },
];

export const SAVE_KEY = 'astral-archive-v1';
export const MAX_LEVEL = 10;
const safeInt = (value, fallback = 0, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, max) : fallback;
export const PITY_LIMIT = 30;
export const LANGUAGES = ['en', 'zh'];
export const ACHIEVEMENTS = [
  { id: 'first-observation', symbol: '✧', goal: 1, progress: state => state.total },
  { id: 'ten-voyager', symbol: '⌁', goal: 1, progress: state => state.tenPulls },
  { id: 'rare-discovery', symbol: '✦', goal: 1, progress: state => CARDS.some(card => card.tier >= 2 && state.collection[card.id]) ? 1 : 0 },
  { id: 'lucky-tuning-3', symbol: '◈', goal: 3, progress: state => state.level },
  { id: 'collector-5', symbol: '⟡', goal: 5, progress: state => ownedCount(state) },
  { id: 'light-chaser', symbol: '☄', goal: 100, progress: state => state.total },
  { id: 'collector-15', symbol: '♛', goal: CARDS.length, progress: state => ownedCount(state) },
];
export function ownedCount(state) { return CARDS.filter(card => state.collection[card.id]).length; }
export function freshState() {
  return { version: 1, total: 0, dust: 0, level: 0, pity: 0, collection: {}, history: [], last: null, sound: false, lang: 'en', tenPulls: 0, achievements: {} };
}
export function restoreState(raw) {
  try {
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 1) return freshState();
    const state = freshState();
    for (const key of ['total', 'dust']) state[key] = safeInt(saved[key]);
    state.level = safeInt(saved.level, 0, MAX_LEVEL);
    state.pity = safeInt(saved.pity, 0, PITY_LIMIT - 1);
    for (const card of CARDS) {
      const count = safeInt(saved.collection?.[card.id]);
      if (count) state.collection[card.id] = count;
    }
    state.history = Array.isArray(saved.history) ? saved.history.filter(id => CARDS.some(card => card.id === id)).slice(0, 8) : [];
    state.last = CARDS.some(card => card.id === saved.last) ? saved.last : null;
    state.sound = saved.sound === true;
    state.lang = LANGUAGES.includes(saved.lang) ? saved.lang : 'en';
    state.tenPulls = safeInt(saved.tenPulls);
    for (const achievement of ACHIEVEMENTS) {
      const unlockedAt = safeInt(saved.achievements?.[achievement.id]);
      if (unlockedAt) state.achievements[achievement.id] = unlockedAt;
    }
    return state;
  } catch { return freshState(); }
}
export function luck(level) { return 1 + safeInt(level, 0, MAX_LEVEL) * .2; }
export function probabilities(level = 0, guaranteed = false) {
  const weights = TIERS.map((tier, index) => guaranteed && index < 2 ? 0 : tier.weight * (index >= 2 ? luck(level) : 1));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map(weight => weight / total);
}
export function upgradeCost(level) { return Math.round(40 * 1.7 ** level); }
export function upgrade(state) {
  if (state.level >= MAX_LEVEL || state.dust < upgradeCost(state.level)) return false;
  state.dust -= upgradeCost(state.level);
  state.level += 1;
  return true;
}
export function draw(state, random = Math.random) {
  const guaranteed = state.pity >= PITY_LIMIT - 1;
  const chances = probabilities(state.level, guaranteed);
  const ticket = Math.max(0, Math.min(1 - Number.EPSILON, random()));
  let accumulated = 0;
  let tierIndex = chances.length - 1;
  for (let index = 0; index < chances.length; index += 1) {
    accumulated += chances[index];
    if (ticket < accumulated) { tierIndex = index; break; }
  }
  const available = CARDS.filter(card => card.tier === tierIndex);
  const card = available[Math.min(available.length - 1, Math.floor(Math.max(0, random()) * available.length))];
  const isNew = !state.collection[card.id];
  const earned = isNew ? 1 : TIERS[tierIndex].dust;
  state.collection[card.id] = (state.collection[card.id] || 0) + 1;
  state.total += 1;
  state.dust += earned;
  state.pity = tierIndex >= 2 ? 0 : state.pity + 1;
  state.last = card.id;
  state.history = [card.id, ...state.history].slice(0, 8);
  return { card, isNew, earned, guaranteed };
}
export function drawBatch(state, count = 1, random = Math.random) {
  const results = Array.from({ length: count }, () => draw(state, random));
  if (count === 10) state.tenPulls += 1;
  return results;
}
export function achievementProgress(state) {
  return ACHIEVEMENTS.map(achievement => {
    const value = Math.min(achievement.goal, achievement.progress(state));
    return { ...achievement, value, unlocked: Boolean(state.achievements[achievement.id]) };
  });
}
export function checkAchievements(state, now = Date.now()) {
  const unlocked = [];
  for (const achievement of ACHIEVEMENTS) {
    if (state.achievements[achievement.id] || achievement.progress(state) < achievement.goal) continue;
    state.achievements[achievement.id] = Math.max(1, Math.floor(now));
    unlocked.push(achievement);
  }
  return unlocked;
}
export function serializeState(state) { return JSON.stringify(state); }
