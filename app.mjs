import { CARDS, TIERS, SAVE_KEY, MAX_LEVEL, PITY_LIMIT, freshState, restoreState, serializeState, probabilities, luck, upgradeCost, upgrade, drawBatch, ownedCount, achievementProgress, checkAchievements } from './model.mjs';
import { translate, cardName, cardSubtitle, cardLore, tierName } from './i18n.mjs';

const element = id => document.getElementById(id);
let state;
let storageAvailable = true;
try { state = restoreState(localStorage.getItem(SAVE_KEY)); } catch { state = freshState(); storageAvailable = false; }
let numberFormat;
let busy = false;
let automatic = false;
let autoTimer;
let audioContext;
let toastTimer;
let burstFrame;
let artCounter = 0;
let discoveryKey = 'draw.waiting';
let renderResult = () => t(state.last ? 'draw.restored' : 'draw.prompt');
let renderDialog = null;
const dialog = element('info-dialog');
const t = (key, values) => translate(state.lang, key, values);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const name = card => cardName(card, state.lang);
const tierLabel = index => tierName(TIERS[index], state.lang);

function art(card) {
  artCounter += 1;
  const prefix = `art-${artCounter}`;
  const color = TIERS[card.tier].color;
  const stars = Array.from({ length: 34 }, (_, index) => {
    const horizontal = 15 + ((index * 67 + card.name.charCodeAt(0)) % 200);
    const vertical = 30 + ((index * 37 + card.name.charCodeAt(1)) % 187);
    return `<circle cx="${horizontal}" cy="${vertical}" r="${index % 7 === 0 ? 1.3 : .6}" fill="${index % 4 === 0 ? color : '#b5cbd6'}" opacity="${.15 + (index % 5) * .12}"/>`;
  }).join('');
  const patterns = {
    dust: `<path d="M43 157L87 120L113 146L152 91L186 120" fill="none" stroke="${color}" stroke-width=".8" opacity=".5"/><g fill="${color}"><circle cx="43" cy="157" r="2"/><circle cx="87" cy="120" r="3"/><circle cx="113" cy="146" r="2"/><circle cx="152" cy="91" r="3"/><circle cx="186" cy="120" r="2"/></g><path d="M115 85L120 110L145 115L120 120L115 145L110 120L85 115L110 110Z" fill="url(#${prefix}-metal)"/><circle cx="115" cy="115" r="22" fill="url(#${prefix}-glow)"/>`,
    moon: `<circle cx="115" cy="123" r="49" fill="url(#${prefix}-planet)"/><path d="M126 75C78 102 78 147 128 171C166 161 180 112 151 86Z" fill="#081725" opacity=".88"/><g fill="#3b5968" opacity=".4"><circle cx="91" cy="107" r="8"/><circle cx="95" cy="142" r="12"/><circle cx="79" cy="125" r="4"/></g><circle cx="115" cy="123" r="57" fill="none" stroke="${color}" stroke-width=".5" opacity=".22"/>`,
    comet: `<path d="M67 153L185 60L130 143Z" fill="url(#${prefix}-tail)"/><path d="M70 151L174 72M75 156L160 98" stroke="${color}" opacity=".4"/><circle cx="76" cy="149" r="30" fill="url(#${prefix}-glow)"/><circle cx="76" cy="149" r="10" fill="url(#${prefix}-planet)"/><path d="M76 126V172M53 149H99" stroke="${color}" opacity=".5"/>`,
    seed: `<g transform="translate(115 124)"><ellipse rx="54" ry="23" fill="none" stroke="${color}" opacity=".4" transform="rotate(-43)"/><ellipse rx="54" ry="23" fill="none" stroke="${color}" opacity=".2" transform="rotate(43)"/><path d="M0-38C43-16 42 15 0 39C-42 15-43-16 0-38Z" fill="url(#${prefix}-planet)" opacity=".8"/><path d="M0-38V39M0 6L22-12M0 21L-20 3" fill="none" stroke="${color}" opacity=".7"/></g>`,
    ring: `<ellipse cx="115" cy="125" rx="83" ry="27" fill="none" stroke="${color}" opacity=".14" transform="rotate(-26 115 125)"/><circle cx="115" cy="125" r="41" fill="url(#${prefix}-planet)"/><path d="M77 105C106 122 130 104 151 117M76 126C101 139 138 124 153 135M86 148C108 154 132 145 142 150" fill="none" stroke="#071b28" stroke-width="5" opacity=".2"/><ellipse cx="115" cy="125" rx="74" ry="17" fill="none" stroke="${color}" stroke-width="7" opacity=".5" transform="rotate(-26 115 125)"/><path d="M78 107A41 41 0 0 1 147 100" fill="none" stroke="${color}" opacity=".4"/>`,
    signal: `<g fill="none" stroke="${color}"><path d="M52 145V111M68 163V95M84 154V104M100 179V79M116 153V105M132 165V93M148 145V113M164 152V106M180 138V120" stroke-width="2"/><ellipse cx="116" cy="129" rx="74" ry="52" opacity=".15"/><ellipse cx="116" cy="129" rx="85" ry="62" opacity=".08"/></g><circle cx="116" cy="129" r="42" fill="url(#${prefix}-glow)"/>`,
    tide: `<g fill="none" stroke="${color}">${[0,1,2,3,4,5,6].map(index=>`<path d="M35 ${90+index*12}C70 ${40+index*12} 97 ${160+index*8} 128 ${100+index*8}S180 ${80+index*8} 197 ${95+index*9}" opacity="${.15+index*.08}"/>`).join('')}</g><circle cx="116" cy="130" r="40" fill="url(#${prefix}-glow)"/>`,
    sun: `<circle cx="115" cy="124" r="76" fill="url(#${prefix}-glow)"/><g stroke="${color}" opacity=".4">${Array.from({length:24},(_,index)=>`<path d="M115 60V${index%3===0?45:53}" transform="rotate(${index*15} 115 124)"/>`).join('')}</g><circle cx="115" cy="124" r="43" fill="url(#${prefix}-planet)"/><circle cx="115" cy="124" r="47" fill="none" stroke="${color}" opacity=".6"/><path d="M90 107Q114 87 138 109M86 127Q110 114 143 131" fill="none" stroke="#cbe7ff" opacity=".3"/>`,
    gate: `<g fill="none" stroke="${color}"><ellipse cx="115" cy="124" rx="43" ry="65" stroke-width="2" opacity=".7"/><ellipse cx="115" cy="124" rx="34" ry="55" opacity=".3"/><ellipse cx="115" cy="124" rx="52" ry="74" stroke-dasharray="2 9" opacity=".4"/></g><ellipse cx="115" cy="124" rx="39" ry="60" fill="url(#${prefix}-glow)"/><path d="M105 82L124 110L103 143L122 169" stroke="#cce4ff" fill="none" opacity=".5"/>`,
    garden: `<g fill="none" stroke="${color}" opacity=".8"><path d="M115 168V95M115 125Q83 126 75 99Q104 98 115 125M115 143Q145 141 151 111Q121 117 115 143M115 107Q90 84 115 60Q140 84 115 107" fill="url(#${prefix}-glow)"/><ellipse cx="115" cy="162" rx="65" ry="20" opacity=".3"/><ellipse cx="115" cy="162" rx="47" ry="12" opacity=".3"/></g><circle cx="115" cy="168" r="4" fill="${color}"/>`,
    eclipse: `<circle cx="115" cy="124" r="80" fill="url(#${prefix}-glow)"/><circle cx="115" cy="124" r="48" fill="${color}"/><circle cx="110" cy="121" r="47" fill="#091421"/><circle cx="115" cy="124" r="55" fill="none" stroke="${color}" opacity=".2"/><path d="M153 141L158 160L177 165L158 169L153 188L149 169L130 165L149 160Z" fill="#e3d1ff"/>`,
    whale: `<path d="M42 135C56 83 123 75 151 112L182 91L176 117L199 127L159 134C152 167 82 184 48 143L34 155Z" fill="url(#${prefix}-planet)"/><path d="M52 139C85 153 127 160 157 133M87 146L109 166L113 148" fill="none" stroke="${color}" opacity=".8"/><circle cx="65" cy="126" r="2" fill="#eef2ff"/><path d="M83 90Q69 70 86 61M86 83Q100 65 96 54" fill="none" stroke="${color}" opacity=".5"/>`,
    crown: `<circle cx="115" cy="126" r="78" fill="url(#${prefix}-glow)"/><path d="M57 106L87 124L115 77L143 124L173 106L158 162H72Z" fill="url(#${prefix}-planet)" stroke="${color}" stroke-width=".8"/><path d="M74 151H156M87 124L96 148M143 124L134 148" stroke="#f4dfa7" opacity=".4"/><g fill="#ffe6b8"><circle cx="57" cy="103" r="3"/><circle cx="115" cy="73" r="4"/><circle cx="173" cy="103" r="3"/></g><path d="M115 107L124 126L115 143L106 126Z" fill="#071b2b" opacity=".7"/>`,
    hourglass: `<circle cx="115" cy="125" r="75" fill="url(#${prefix}-glow)"/><g fill="none" stroke="${color}"><circle cx="115" cy="125" r="70" opacity=".3" stroke-dasharray="1 7"/><path d="M79 71H151M79 179H151M84 76C83 107 137 143 146 175M146 76C147 107 93 143 84 175" stroke-width="2"/></g><path d="M91 84H139L115 117Z" fill="url(#${prefix}-planet)"/><path d="M91 168L115 145L139 168Z" fill="url(#${prefix}-planet)"/><path d="M115 122V140" stroke="${color}" stroke-dasharray="1 3"/>`,
    origin: `<circle cx="115" cy="124" r="95" fill="url(#${prefix}-glow)"/><g fill="none" stroke="${color}" opacity=".5"><circle cx="115" cy="124" r="62"/><circle cx="115" cy="124" r="73" stroke-dasharray="1 6"/><path d="M115 46V202M37 124H193M60 69L170 179M60 179L170 69"/></g><path d="M115 57L126 110L179 124L126 137L115 190L104 137L51 124L104 110Z" fill="url(#${prefix}-metal)"/><circle cx="115" cy="124" r="13" fill="#fffce5"/>`,
  };
  return `<svg viewBox="0 0 230 315" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="${prefix}-bg" cx="50%" cy="37%" r="70%"><stop offset="0" stop-color="${color}" stop-opacity=".13"/><stop offset="1" stop-color="#081624"/></radialGradient><radialGradient id="${prefix}-glow"><stop offset="0" stop-color="${color}" stop-opacity=".5"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><linearGradient id="${prefix}-planet" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color}"/><stop offset=".5" stop-color="${color}" stop-opacity=".5"/><stop offset="1" stop-color="#102839"/></linearGradient><linearGradient id="${prefix}-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3d5"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="#536d79"/></linearGradient><linearGradient id="${prefix}-tail" x1="0" y1="1" x2="1" y2="0"><stop stop-color="${color}" stop-opacity=".8"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><rect width="230" height="315" fill="url(#${prefix}-bg)"/>${stars}<circle cx="115" cy="124" r="89" fill="none" stroke="${color}" stroke-width=".4" opacity=".15"/>${patterns[card.art]}<path d="M24 210H88M142 210H206" stroke="${color}" opacity=".25" stroke-width=".5"/></svg>`;
}

function baseCardChance(card) { return TIERS[card.tier].weight / CARDS.filter(entry => entry.tier === card.tier).length; }
function formatPercent(chance) {
  if (chance === 0) return '0%';
  if (chance < .000001) return `${(chance * 100).toLocaleString('en-US', { maximumSignificantDigits: 5 })}%`;
  return `${(chance * 100).toLocaleString('en-US', { maximumFractionDigits: 6 })}%`;
}
function hero(card) {
  const tier = TIERS[card.tier];
  const tierTag = state.lang === 'zh' ? `${tier.name} · ${tier.id.toUpperCase()}` : tier.nameEn.toUpperCase();
  return `<article class="celestial-card" style="--tier:${tier.color}" aria-label="${name(card)}, ${tierLabel(card.tier)}"><div class="card-art">${art(card)}</div><div class="card-top"><span>NO. ${String(CARDS.indexOf(card) + 1).padStart(3,'0')}</span><span>${tierTag}</span></div><span class="card-seal">✧</span><div class="card-bottom"><h3>${name(card)}</h3><p class="card-en" lang="${state.lang === 'zh' ? 'en' : 'zh-CN'}">${cardSubtitle(card, state.lang)}</p><p class="card-odds">${t('card.baseOdds', { chance: formatPercent(baseCardChance(card)) })}</p></div></article>`;
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, serializeState(state)); storageAvailable = true; }
  catch { storageAvailable = false; }
  element('save-status').textContent = t(storageAvailable ? 'save.ok' : 'save.fail');
}
function notify(message) {
  element('toast').textContent = message;
  element('toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element('toast').classList.remove('visible'), 3200);
}
function unlockAchievements() {
  const unlocked = checkAchievements(state);
  if (unlocked.length) notify(t('achievements.unlocked', { name: unlocked.map(item => t(`ach.${item.id}`)).join(' · ') }));
  return unlocked;
}
function achievementRow(item, detailed = false) {
  const progress = item.goal > 1 ? ` · ${numberFormat.format(item.value)} / ${numberFormat.format(item.goal)}` : '';
  const date = detailed && item.unlocked ? `<time>${new Date(state.achievements[item.id]).toLocaleDateString(state.lang === 'zh' ? 'zh-CN' : 'en-US')}</time>` : '';
  const bar = detailed ? `<span class="achievement-bar"><i style="width:${item.value / item.goal * 100}%"></i></span>` : '';
  return `<div class="milestone ${item.unlocked ? 'completed' : ''}" data-achievement="${item.id}"><span class="milestone-icon">${item.symbol}</span><div><strong>${t(`ach.${item.id}`)}</strong><small>${t(`ach.${item.id}.desc`)}${progress}</small>${bar}</div>${item.unlocked ? `<span class="check">✓${date}</span>` : ''}</div>`;
}
function renderStats() {
  const owned = ownedCount(state);
  element('total-count').textContent = numberFormat.format(state.total);
  element('discovered-count').textContent = owned;
  element('dust-count').textContent = numberFormat.format(state.dust);
  element('luck-count').innerHTML = `${luck(state.level).toFixed(1)}<small>×</small>`;
  element('level-label').textContent = `LV. ${state.level}`;
  element('current-luck').textContent = `${luck(state.level).toFixed(1)}×`;
  element('next-luck').textContent = state.level >= MAX_LEVEL ? 'MAX' : `${luck(state.level + 1).toFixed(1)}×`;
  element('upgrade-cost').textContent = state.level >= MAX_LEVEL ? 'MAX' : numberFormat.format(upgradeCost(state.level));
  element('upgrade-button').disabled = busy || state.level >= MAX_LEVEL || state.dust < upgradeCost(state.level);
  element('upgrade-note').textContent = t(state.level >= MAX_LEVEL ? 'upgrade.max' : 'upgrade.note');
  element('pity-count').textContent = state.pity;
  element('pity-fill').style.width = `${state.pity / PITY_LIMIT * 100}%`;
  element('collection-counter').textContent = `${owned} / ${CARDS.length}`;
  element('history-list').innerHTML = state.history.length ? state.history.map(id => {
    const card = CARDS.find(entry => entry.id === id);
    return `<li style="--tier:${TIERS[card.tier].color}"><span class="history-dot"></span><span>${name(card)}</span><small>${tierLabel(card.tier)}</small></li>`;
  }).join('') : `<li class="history-empty">${t('history.empty')}</li>`;
  const achievements = achievementProgress(state);
  const unlockedCount = achievements.filter(item => item.unlocked).length;
  const locked = achievements.filter(item => !item.unlocked);
  const featured = [...locked, ...achievements.filter(item => item.unlocked).reverse()].slice(0, 4);
  element('achievement-count').textContent = `${unlockedCount} / ${achievements.length}`;
  element('milestones').innerHTML = achievements.filter(item => featured.includes(item)).map(item => achievementRow(item)).join('');
  element('sound-button').classList.toggle('sound-on', state.sound);
  element('sound-button').setAttribute('aria-label', t(state.sound ? 'sound.off' : 'sound.on'));
  element('sound-button').title = t(state.sound ? 'sound.off' : 'sound.on');
}
function renderCollection() {
  const filter = element('collection-filter').value;
  const visible = CARDS.filter(card => filter === 'all' || (filter === 'owned' && state.collection[card.id]) || (filter === 'missing' && !state.collection[card.id]) || (filter === 'rare' && card.tier >= 2));
  element('collection-grid').innerHTML = visible.map(card => {
    const owned = state.collection[card.id] || 0;
    const status = owned ? t('collection.ownedCount', { count: numberFormat.format(owned) }) : t('collection.notOwned');
    return `<button class="collection-item ${owned ? '' : 'locked'}" data-card="${card.id}" style="--tier:${TIERS[card.tier].color}" aria-label="${t('collection.aria', { name: name(card), status })}"><div class="mini-art">${art(card)}<span class="mini-number">${String(CARDS.indexOf(card) + 1).padStart(3,'0')}</span>${owned ? `<span class="mini-count">× ${numberFormat.format(owned)}</span>` : '<span class="undiscovered-overlay">◇</span>'}</div><div class="mini-info"><div><h3>${name(card)}</h3><small>${tierLabel(card.tier)}</small></div><p>${owned ? cardSubtitle(card, state.lang) : t('collection.awaiting')}</p></div></button>`;
  }).join('');
  element('empty-collection').hidden = visible.length > 0;
}
function renderDiscovery() {
  element('discovery-state').innerHTML = discoveryKey === 'draw.waiting' ? `<i class="status-dot"></i> ${t(discoveryKey)}` : t(discoveryKey);
}
function applyLanguage() {
  numberFormat = new Intl.NumberFormat(state.lang === 'zh' ? 'zh-CN' : 'en-US');
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('meta.title');
  document.querySelector('meta[name="description"]').setAttribute('content', t('meta.description'));
  document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(node => { node.innerHTML = t(node.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-aria]').forEach(node => node.setAttribute('aria-label', t(node.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-title]').forEach(node => { node.title = t(node.dataset.i18nTitle); });
  element('lang-button').lang = state.lang === 'zh' ? 'en' : 'zh-CN';
  element('auto-label').textContent = t(automatic ? 'auto.stop' : 'auto.start');
  element('hero-card').innerHTML = hero(CARDS.find(card => card.id === state.last) || CARDS.find(card => card.id === 'ring'));
  element('result-message').innerHTML = renderResult();
  renderDiscovery();
  renderStats();
  renderCollection();
  persist();
  if (dialog.open && renderDialog) element('dialog-content').innerHTML = renderDialog();
}
function sound(tier = 0) {
  if (!state.sound) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
    const base = 330 + tier * 70;
    [1, 1.25, 1.5].forEach((ratio, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = base * ratio;
      const start = audioContext.currentTime + index * .07;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.035, start + .025);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .6);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + .65);
    });
  } catch { state.sound = false; renderStats(); persist(); notify(t('sound.unsupported')); }
}
function celebrate(tierIndex) {
  const stage = element('card-stage');
  const canvas = element('burst-canvas');
  const context = canvas.getContext('2d');
  cancelAnimationFrame(burstFrame);
  context?.clearRect(0, 0, canvas.width, canvas.height);
  stage.classList.remove('glow-pulse');
  if (tierIndex < 2) return;
  const intensity = (tierIndex - 1) / (TIERS.length - 2);
  stage.style.setProperty('--glow-color', TIERS[tierIndex].color);
  stage.style.setProperty('--glow-strength', (.25 + intensity * .5).toFixed(2));
  stage.style.setProperty('--glow-repeat', String(tierIndex >= 5 ? 3 : tierIndex >= 3 ? 2 : 1));
  void stage.offsetWidth;
  stage.classList.add('glow-pulse');
  if (reducedMotion() || !context) return;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const { width, height } = stage.getBoundingClientRect();
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const palette = [TIERS[tierIndex].color, TIERS[tierIndex].color, '#ffe8b8', '#ffffff'];
  const count = Math.round(24 + intensity * 150);
  const speedScale = .8 + intensity * .9;
  const particles = Array.from({ length: count }, (_, index) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = (1.5 + Math.random() * 4.5) * speedScale;
    return { x: width / 2, y: height / 2, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: 1 + Math.random() * (2 + intensity * 2.5), life: 0, max: 45 + Math.random() * (40 + intensity * 40), delay: index % 3 === 0 && tierIndex >= 4 ? 12 : 0, star: Math.random() < .45, spin: Math.random() * Math.PI, color: palette[index % palette.length] };
  });
  const rings = tierIndex >= 3 ? Math.min(3, tierIndex - 2) : 0;
  let frame = 0;
  let previous = performance.now();
  const drawStar = (x, y, size, rotation) => {
    context.save(); context.translate(x, y); context.rotate(rotation); context.beginPath();
    for (let point = 0; point < 8; point += 1) { const radius = point % 2 ? size * .35 : size * 1.8; const angle = point * Math.PI / 4; context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius); }
    context.closePath(); context.fill(); context.restore();
  };
  const step = now => {
    const delta = Math.min(3, (now - previous) / 16.67);
    previous = now;
    frame += delta;
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'lighter';
    for (let ring = 0; ring < rings; ring += 1) {
      const progress = (frame - ring * 10) / 55;
      if (progress <= 0 || progress >= 1) continue;
      context.strokeStyle = TIERS[tierIndex].color;
      context.globalAlpha = (1 - progress) * .55;
      context.lineWidth = 2 * (1 - progress) + .5;
      context.beginPath(); context.arc(width / 2, height / 2, 40 + progress * Math.max(width, height) * .55, 0, Math.PI * 2); context.stroke();
    }
    let alive = false;
    for (const particle of particles) {
      if (frame < particle.delay) { alive = true; continue; }
      particle.life += delta;
      if (particle.life >= particle.max) continue;
      alive = true;
      const drag = Math.pow(.965, delta);
      particle.vx *= drag; particle.vy = particle.vy * drag + .03 * delta;
      particle.x += particle.vx * delta; particle.y += particle.vy * delta;
      particle.spin += .05 * delta;
      context.globalAlpha = Math.max(0, 1 - particle.life / particle.max);
      context.fillStyle = particle.color;
      if (particle.star) drawStar(particle.x, particle.y, particle.size, particle.spin);
      else { context.beginPath(); context.arc(particle.x, particle.y, particle.size * .7, 0, Math.PI * 2); context.fill(); }
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    if (alive || frame < rings * 10 + 55) burstFrame = requestAnimationFrame(step);
    else context.clearRect(0, 0, width, height);
  };
  burstFrame = requestAnimationFrame(step);
}
function setBusy(value) {
  busy = value;
  element('draw-button').disabled = value || automatic;
  element('ten-button').disabled = value || automatic;
  element('upgrade-button').disabled = value || state.level >= MAX_LEVEL || state.dust < upgradeCost(state.level);
}
function setAutomatic(value) {
  automatic = value;
  clearTimeout(autoTimer);
  element('auto-button').setAttribute('aria-pressed', String(value));
  element('auto-label').textContent = t(value ? 'auto.stop' : 'auto.start');
  setBusy(busy);
  if (value && !busy) performDraw(1);
}
function showDialog(render) {
  setAutomatic(false);
  renderDialog = render;
  element('dialog-content').innerHTML = render();
  if (!dialog.open) dialog.showModal();
}
async function performDraw(count) {
  if (busy || dialog.open || document.hidden) return;
  setBusy(true);
  const results = drawBatch(state, count);
  const featured = results.reduce((best, result) => result.card.tier > best.card.tier ? result : best);
  state.last = featured.card.id;
  persist();
  discoveryKey = 'draw.receiving';
  renderDiscovery();
  element('hero-card').innerHTML = hero(featured.card);
  element('card-stage').classList.remove('revealing');
  void element('card-stage').offsetWidth;
  element('card-stage').classList.add('revealing');
  celebrate(featured.card.tier);
  sound(featured.card.tier);
  const delay = reducedMotion() ? 30 : 650;
  await new Promise(resolve => setTimeout(resolve, delay));
  unlockAchievements();
  persist();
  renderStats();
  renderCollection();
  const earned = results.reduce((sum, result) => sum + result.earned, 0);
  const fresh = results.filter(result => result.isNew).length;
  discoveryKey = 'draw.archived';
  renderDiscovery();
  renderResult = count === 1
    ? () => `${t(featured.isNew ? 'result.new' : 'result.again')} · ${name(featured.card)} <span>${t('result.dust', { dust: numberFormat.format(earned) })}</span>${featured.guaranteed ? t('result.pity') : ''}`
    : () => t('result.ten', { count: fresh, dust: numberFormat.format(earned) });
  element('result-message').innerHTML = renderResult();
  setBusy(false);
  if (count === 10) {
    showDialog(() => `<h2>${t('ten.title')}</h2><p>${t('ten.summary', { count: fresh, dust: numberFormat.format(earned) })}</p><div class="batch-grid">${results.map(result => `<div class="batch-card ${result.card.tier >= 2 ? 'batch-rare' : ''}" style="--tier:${TIERS[result.card.tier].color}">${result.isNew ? '<b>NEW</b>' : ''}<span>✧</span><strong>${name(result.card)}</strong><small>${tierLabel(result.card.tier)}</small></div>`).join('')}</div><p>${t('ten.footer')}</p>`);
  }
  if (automatic) autoTimer = setTimeout(() => performDraw(1), 700);
}
function oddsTable() {
  const normal = probabilities(state.level);
  const guaranteed = probabilities(state.level, true);
  const next = state.level < MAX_LEVEL ? probabilities(state.level + 1) : null;
  return `<div class="odds-scroll"><table class="odds-table"><thead><tr><th>${t('odds.tier')}</th><th>${t('odds.current')}</th>${next ? `<th class="odds-next">${t('odds.next', { luck: luck(state.level + 1).toFixed(1) })}</th>` : ''}<th>${t('odds.pity')}</th></tr></thead><tbody>${TIERS.map((tier, index) => `<tr><td style="color:${tier.color}">${tierLabel(index)} <small>/ ${CARDS.filter(card => card.tier === index).length}</small></td><td>${formatPercent(normal[index])}</td>${next ? `<td class="odds-next${next[index] > normal[index] ? ' odds-up' : ''}">${formatPercent(next[index])}</td>` : ''}<td>${formatPercent(guaranteed[index])}</td></tr>`).join('')}</tbody></table></div>`;
}
function oddsIntro() { return `<p>${t('odds.intro', { luck: luck(state.level).toFixed(1), level: state.level })}</p>`; }
function showOdds() {
  showDialog(() => `<h2>${t('odds.title')}</h2>${oddsIntro()}${oddsTable()}<p>${t('odds.rules')}</p><p>${t('odds.origin')}</p>`);
}
function showGuide() {
  showDialog(() => `<h2>${t('guide.title')}</h2><p>${t('guide.intro')}</p><ol class="guide-list">${[1, 2, 3, 4].map(step => `<li>${t(`guide.step${step}`)}</li>`).join('')}</ol><h3 class="dialog-subtitle">${t('guide.oddsTitle')}</h3>${oddsIntro()}${oddsTable()}<p>${t('odds.rules')}</p><p>${t('guide.footer')}</p>`);
}
function showAchievements() {
  showDialog(() => {
    const achievements = achievementProgress(state);
    return `<h2>${t('achievements.modal')}</h2><p>${t('achievements.summary', { done: achievements.filter(item => item.unlocked).length, total: achievements.length })}</p><div class="achievement-list">${achievements.map(item => achievementRow(item, true)).join('')}</div>`;
  });
}

const releaseFocus = event => { if (event.detail > 0) event.currentTarget.blur(); };
element('draw-button').addEventListener('click', event => { releaseFocus(event); performDraw(1); });
element('ten-button').addEventListener('click', event => { releaseFocus(event); performDraw(10); });
element('auto-button').addEventListener('click', event => { releaseFocus(event); setAutomatic(!automatic); });
element('upgrade-button').addEventListener('click', () => {
  if (busy || !upgrade(state)) return;
  const unlocked = checkAchievements(state);
  persist();
  renderStats();
  notify([t('upgrade.done', { luck: luck(state.level).toFixed(1) }), ...unlocked.map(item => t('achievements.unlocked', { name: t(`ach.${item.id}`) }))].join(' · '));
  sound(2);
});
element('lang-button').addEventListener('click', () => { state.lang = state.lang === 'zh' ? 'en' : 'zh'; applyLanguage(); });
element('sound-button').addEventListener('click', () => { state.sound = !state.sound; persist(); renderStats(); if (state.sound) sound(0); });
element('collection-filter').addEventListener('change', renderCollection);
element('rules-button').addEventListener('click', showGuide);
element('odds-button').addEventListener('click', showOdds);
element('achievements-button').addEventListener('click', showAchievements);
element('close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { renderDialog = null; });
dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
element('collection-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-card]');
  if (!button) return;
  const card = CARDS.find(entry => entry.id === button.dataset.card);
  const cardCount = CARDS.filter(entry => entry.tier === card.tier).length;
  showDialog(() => {
    const chance = probabilities(state.level)[card.tier] / cardCount;
    const owned = state.collection[card.id];
    return `<h2>${name(card)}</h2><div class="detail-art">${art(card)}</div><p class="lore">${cardLore(card, state.lang)}</p><p class="detail-meta">${cardSubtitle(card, state.lang)} · ${tierLabel(card.tier)}<br>${owned ? t('detail.owned', { count: numberFormat.format(owned) }) : t('detail.missing')}<br>${t('detail.chance', { chance: formatPercent(chance), dust: numberFormat.format(TIERS[card.tier].dust) })}</p>`;
  });
});
document.addEventListener('keydown', event => {
  const hotkeys = { Space: 1, Enter: 10, NumpadEnter: 10 };
  const count = hotkeys[event.code];
  if (!count || event.repeat || event.altKey || event.ctrlKey || event.metaKey || dialog.open || automatic || ['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName)) return;
  event.preventDefault();
  performDraw(count);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && automatic) { setAutomatic(false); notify(t('auto.paused')); } });
window.addEventListener('pagehide', () => { setAutomatic(false); persist(); });
if (state.last) discoveryKey = 'draw.welcome';
checkAchievements(state);
applyLanguage();
