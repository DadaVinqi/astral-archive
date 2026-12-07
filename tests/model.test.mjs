import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, CARDS, ACHIEVEMENTS, PITY_LIMIT, MAX_LEVEL, freshState, restoreState, serializeState, probabilities, luck, upgradeCost, upgrade, draw, drawBatch, checkAchievements, achievementProgress } from '../model.mjs';
import { STRINGS, translate } from '../i18n.mjs';

const sequence = values => { let index = 0; return () => values[index++ % values.length]; };
const close = (actual, expected, epsilon = 1e-12) => assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≉ ${expected}`);

test('rarity weights sum to one and every tier has cards', () => {
  close(TIERS.reduce((sum, tier) => sum + tier.weight, 0), 1, 1e-9);
  TIERS.forEach((_, index) => assert.ok(CARDS.some(card => card.tier === index)));
  const base = probabilities(0);
  base.forEach((chance, index) => close(chance, TIERS[index].weight / TIERS.reduce((sum, tier) => sum + tier.weight, 0)));
});

test('guaranteed odds exclude Glimmer and Curious tiers', () => {
  const guaranteed = probabilities(0, true);
  assert.equal(guaranteed[0], 0);
  assert.equal(guaranteed[1], 0);
  close(guaranteed.reduce((sum, chance) => sum + chance, 0), 1);
  close(guaranteed[2] / guaranteed[3], TIERS[2].weight / TIERS[3].weight);
});

test('draw picks tiers by cumulative probability', () => {
  const state = freshState();
  assert.equal(draw(state, sequence([0, 0])).card.tier, 0);
  assert.equal(draw(state, sequence([.7, 0])).card.tier, 1);
  assert.equal(draw(state, sequence([.95, 0])).card.tier, 2);
  assert.equal(draw(state, sequence([1, .999])).card.id, 'origin');
});

test('30th pull is guaranteed Rare or higher and resets pity', () => {
  const state = freshState();
  const low = sequence([0, 0]);
  for (let pull = 1; pull < PITY_LIMIT; pull += 1) {
    const result = draw(state, low);
    assert.equal(result.card.tier, 0);
    assert.equal(result.guaranteed, false);
    assert.equal(state.pity, pull);
  }
  const result = draw(state, low);
  assert.equal(result.guaranteed, true);
  assert.ok(result.card.tier >= 2);
  assert.equal(state.pity, 0);
});

test('early Rare result resets pity before the guarantee', () => {
  const state = freshState();
  for (let pull = 0; pull < 10; pull += 1) draw(state, sequence([0, 0]));
  draw(state, sequence([.95, 0]));
  assert.equal(state.pity, 0);
});

test('duplicates earn tier stardust while new cards earn one', () => {
  const state = freshState();
  assert.equal(draw(state, sequence([0, 0])).earned, 1);
  const duplicate = draw(state, sequence([0, 0]));
  assert.equal(duplicate.isNew, false);
  assert.equal(duplicate.earned, TIERS[0].dust);
  assert.equal(state.dust, 1 + TIERS[0].dust);
});

test('stardust luck upgrades cost, cap, and boost rare weights', () => {
  assert.equal(luck(0), 1);
  close(luck(3), 1.6);
  assert.equal(luck(99), luck(MAX_LEVEL));
  const state = freshState();
  assert.equal(upgrade(state), false);
  state.dust = upgradeCost(0) + upgradeCost(1);
  assert.equal(upgrade(state), true);
  assert.equal(upgrade(state), true);
  assert.equal(state.level, 2);
  assert.equal(state.dust, 0);
  state.level = MAX_LEVEL; state.dust = 1e9;
  assert.equal(upgrade(state), false);
  const base = probabilities(0);
  const boosted = probabilities(5);
  for (let index = 2; index < TIERS.length; index += 1) assert.ok(boosted[index] > base[index]);
  assert.ok(boosted[0] < base[0]);
  close(boosted[2] / boosted[0], (TIERS[2].weight * luck(5)) / TIERS[0].weight);
});

test('drawBatch performs ten pulls and counts 10x sessions', () => {
  const state = freshState();
  assert.equal(drawBatch(state, 10, sequence([0, 0])).length, 10);
  assert.equal(state.total, 10);
  assert.equal(state.tenPulls, 1);
  drawBatch(state, 1, sequence([0, 0]));
  assert.equal(state.tenPulls, 1);
});

test('achievements unlock exactly once when goals are met', () => {
  const state = freshState();
  assert.deepEqual(checkAchievements(state, 1000), []);
  draw(state, sequence([0, 0]));
  assert.deepEqual(checkAchievements(state, 1000).map(item => item.id), ['first-observation']);
  assert.deepEqual(checkAchievements(state, 2000), []);
  assert.equal(state.achievements['first-observation'], 1000);
  drawBatch(state, 10, sequence([0, 0]));
  assert.ok(checkAchievements(state).some(item => item.id === 'ten-voyager'));
  draw(state, sequence([.95, 0]));
  assert.ok(checkAchievements(state).some(item => item.id === 'rare-discovery'));
  state.level = 3;
  assert.ok(checkAchievements(state).some(item => item.id === 'lucky-tuning-3'));
  CARDS.slice(0, 5).forEach(card => { state.collection[card.id] = 1; });
  assert.ok(checkAchievements(state).some(item => item.id === 'collector-5'));
  CARDS.forEach(card => { state.collection[card.id] = 1; });
  state.total = 100;
  assert.deepEqual(checkAchievements(state).map(item => item.id).sort(), ['collector-15', 'light-chaser']);
  assert.ok(achievementProgress(state).every(item => item.unlocked && item.value === item.goal));
});

test('save state round-trips through serialization', () => {
  const state = freshState();
  drawBatch(state, 10, sequence([.3, .5, .95, .2]));
  state.dust = 500; state.lang = 'zh'; state.sound = true;
  upgrade(state);
  checkAchievements(state, 123456);
  assert.deepEqual(restoreState(serializeState(state)), state);
});

test('restoreState sanitizes corrupt or legacy saves', () => {
  assert.deepEqual(restoreState('not json'), freshState());
  assert.deepEqual(restoreState(JSON.stringify({ version: 2, total: 5 })), freshState());
  const legacy = restoreState(JSON.stringify({ version: 1, total: 12, dust: 30, level: 2, pity: 12, collection: { dust: 2 }, history: ['dust'], last: 'dust', sound: false }));
  assert.equal(legacy.lang, 'en');
  assert.equal(legacy.tenPulls, 0);
  assert.deepEqual(legacy.achievements, {});
  const hostile = restoreState(JSON.stringify({ version: 1, total: -4, level: 99, pity: 500, lang: 'fr', tenPulls: 'x', collection: { fake: 3, moon: 1.5 }, history: ['fake', 'moon'], achievements: { 'first-observation': 5, bogus: 9, 'ten-voyager': -1 } }));
  assert.equal(hostile.total, 0);
  assert.equal(hostile.level, MAX_LEVEL);
  assert.equal(hostile.pity, PITY_LIMIT - 1);
  assert.equal(hostile.lang, 'en');
  assert.equal(hostile.tenPulls, 0);
  assert.deepEqual(hostile.collection, {});
  assert.deepEqual(hostile.history, ['moon']);
  assert.deepEqual(hostile.achievements, { 'first-observation': 5 });
});

test('English and Chinese strings cover the same keys including every achievement', () => {
  assert.deepEqual(Object.keys(STRINGS.zh).sort(), Object.keys(STRINGS.en).sort());
  for (const achievement of ACHIEVEMENTS) for (const lang of ['en', 'zh']) {
    assert.ok(STRINGS[lang][`ach.${achievement.id}`]);
    assert.ok(STRINGS[lang][`ach.${achievement.id}.desc`]);
  }
  assert.equal(translate('en', 'upgrade.done', { luck: '1.2' }), 'Tuning complete · luck weight now 1.2×');
  assert.ok(CARDS.every(card => card.loreEn) && TIERS.every(tier => tier.nameEn));
});
