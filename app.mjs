import { CARDS, TIERS, SAVE_KEY, MAX_LEVEL, freshState, restoreState, probabilities, luck, upgradeCost, upgrade, draw } from './model.mjs';

const element = id => document.getElementById(id);
const numberFormat = new Intl.NumberFormat('zh-CN');
let state;
let storageAvailable = true;
try { state = restoreState(localStorage.getItem(SAVE_KEY)); } catch { state = freshState(); storageAvailable = false; }
let busy = false;
let automatic = false;
let autoTimer;
let audioContext;
let toastTimer;
let artCounter = 0;
const dialog = element('info-dialog');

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
  return `<article class="celestial-card" style="--tier:${tier.color}" aria-label="${card.name}，${tier.name}"><div class="card-art">${art(card)}</div><div class="card-top"><span>NO. ${String(CARDS.indexOf(card) + 1).padStart(3,'0')}</span><span>${tier.name} · ${tier.id.toUpperCase()}</span></div><span class="card-seal">✧</span><div class="card-bottom"><h3>${card.name}</h3><p class="card-en">${card.en}</p><p class="card-odds">基础概率 ${formatPercent(baseCardChance(card))}</p></div></article>`;
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); storageAvailable = true; }
  catch { storageAvailable = false; }
  element('save-status').textContent = storageAvailable ? '进度自动保存在此浏览器' : '浏览器存储不可用 · 本次进度仅保留至关闭页面';
}
function notify(message) {
  element('toast').textContent = message;
  element('toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element('toast').classList.remove('visible'), 3200);
}
function renderStats() {
  const owned = Object.keys(state.collection).length;
  element('total-count').textContent = numberFormat.format(state.total);
  element('discovered-count').textContent = owned;
  element('dust-count').textContent = numberFormat.format(state.dust);
  element('luck-count').innerHTML = `${luck(state.level).toFixed(1)}<small>×</small>`;
  element('level-label').textContent = `LV. ${state.level}`;
  element('current-luck').textContent = `${luck(state.level).toFixed(1)}×`;
  element('next-luck').textContent = state.level >= MAX_LEVEL ? 'MAX' : `${luck(state.level + 1).toFixed(1)}×`;
  element('upgrade-cost').textContent = state.level >= MAX_LEVEL ? 'MAX' : numberFormat.format(upgradeCost(state.level));
  element('upgrade-button').disabled = busy || state.level >= MAX_LEVEL || state.dust < upgradeCost(state.level);
  element('upgrade-note').textContent = state.level >= MAX_LEVEL ? '观测仪已达到最高等级' : '重复天体会转化为额外星尘';
  element('pity-count').textContent = state.pity;
  element('pity-fill').style.width = `${state.pity / 30 * 100}%`;
  element('collection-counter').textContent = `${owned} / ${CARDS.length}`;
  element('history-list').innerHTML = state.history.length ? state.history.map(id => {
    const card = CARDS.find(entry => entry.id === id);
    return `<li style="--tier:${TIERS[card.tier].color}"><span class="history-dot"></span><span>${card.name}</span><small>${TIERS[card.tier].name}</small></li>`;
  }).join('') : '<li class="history-empty">第一段故事，<br>从一次观测开始。</li>';
  const milestones = [
    { title: '第一次仰望', description: '完成你的首次观测', done: state.total > 0, symbol: '✧' },
    { title: '星海旅人', description: `发现 8 种不同天体 · ${Math.min(owned, 8)} / 8`, done: owned >= 8, symbol: '⌁' },
    { title: '追光者', description: `完成 100 次观测 · ${Math.min(state.total, 100)} / 100`, done: state.total >= 100, symbol: '⟡' },
  ];
  element('milestones').innerHTML = milestones.map(item => `<div class="milestone ${item.done ? 'completed' : ''}"><span class="milestone-icon">${item.symbol}</span><div><strong>${item.title}</strong><small>${item.description}</small></div>${item.done ? '<span class="check">✓</span>' : ''}</div>`).join('');
  element('sound-button').classList.toggle('sound-on', state.sound);
  element('sound-button').setAttribute('aria-label', state.sound ? '关闭声音' : '开启声音');
  element('sound-button').title = state.sound ? '关闭声音' : '开启声音';
}
function renderCollection() {
  const filter = element('collection-filter').value;
  const visible = CARDS.filter(card => filter === 'all' || (filter === 'owned' && state.collection[card.id]) || (filter === 'missing' && !state.collection[card.id]) || (filter === 'rare' && card.tier >= 2));
  element('collection-grid').innerHTML = visible.map(card => {
    const owned = state.collection[card.id] || 0;
    return `<button class="collection-item ${owned ? '' : 'locked'}" data-card="${card.id}" style="--tier:${TIERS[card.tier].color}" aria-label="${card.name}，${owned ? `已发现 ${owned} 张` : '尚未发现'}，查看详情"><div class="mini-art">${art(card)}<span class="mini-number">${String(CARDS.indexOf(card) + 1).padStart(3,'0')}</span>${owned ? `<span class="mini-count">× ${numberFormat.format(owned)}</span>` : '<span class="undiscovered-overlay">◇</span>'}</div><div class="mini-info"><div><h3>${card.name}</h3><small>${TIERS[card.tier].name}</small></div><p>${owned ? card.en : 'AWAITING DISCOVERY'}</p></div></button>`;
  }).join('');
  element('empty-collection').hidden = visible.length > 0;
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
  } catch { state.sound = false; renderStats(); persist(); notify('此浏览器暂不支持音效'); }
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
  element('auto-button').innerHTML = `<span class="toggle"><i></i></span>${value ? '停止自动观测' : '自动观测'}`;
  setBusy(busy);
  if (value && !busy) performDraw(1);
}
function showDialog(content) {
  setAutomatic(false);
  element('dialog-content').innerHTML = content;
  if (!dialog.open) dialog.showModal();
}
async function performDraw(count) {
  if (busy || dialog.open || document.hidden) return;
  setBusy(true);
  const results = Array.from({ length: count }, () => draw(state));
  const featured = results.reduce((best, result) => result.card.tier > best.card.tier ? result : best);
  state.last = featured.card.id;
  persist();
  element('discovery-state').textContent = '✧ 正在接收星光';
  element('hero-card').innerHTML = hero(featured.card);
  element('card-stage').classList.remove('revealing');
  void element('card-stage').offsetWidth;
  element('card-stage').classList.add('revealing');
  sound(featured.card.tier);
  const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 650;
  await new Promise(resolve => setTimeout(resolve, delay));
  renderStats();
  renderCollection();
  const earned = results.reduce((sum, result) => sum + result.earned, 0);
  element('discovery-state').textContent = '✧ 信号已归档';
  element('result-message').innerHTML = count === 1 ? `${featured.isNew ? '<strong>新发现</strong>' : '再次相遇'} · ${featured.card.name} <span>＋${earned} 星尘</span>${featured.guaranteed ? ' · 保底已触发' : ''}` : `十次观测完成 · <strong>${results.filter(result=>result.isNew).length} 种新发现</strong> · ＋${earned} 星尘`;
  setBusy(false);
  if (count === 10) {
    showDialog(`<h2>这一次，群星为你而来。</h2><p>10 次观测 · ${results.filter(result=>result.isNew).length} 种新发现 · 获得 ${earned} 星尘</p><div class="batch-grid">${results.map(result=>`<div class="batch-card" style="--tier:${TIERS[result.card.tier].color}">${result.isNew ? '<b>NEW</b>' : ''}<span>✧</span><strong>${result.card.name}</strong><small>${TIERS[result.card.tier].name}</small></div>`).join('')}</div><p>所有天体已收入星图。重复天体获得对应星尘，可用于调谐观测仪。</p>`);
  }
  if (automatic) autoTimer = setTimeout(() => performDraw(1), 700);
}
function showOdds() {
  const normal = probabilities(state.level);
  const guaranteed = probabilities(state.level, true);
  showDialog(`<h2>每一种可能，都有答案。</h2><p>当前幸运倍率 <strong>${luck(state.level).toFixed(1)}×</strong>。以下为各稀有度总概率，同档天体等概率。幸运只增加稀有及以上权重，再对整个卡池归一化。</p><table class="odds-table"><thead><tr><th>稀有度 / 张数</th><th>当前单抽概率</th><th>保底抽概率</th></tr></thead><tbody>${TIERS.map((tier,index)=>`<tr><td style="color:${tier.color}">${tier.name} <small>/ ${CARDS.filter(card=>card.tier===index).length}</small></td><td>${formatPercent(normal[index])}</td><td>${formatPercent(guaranteed[index])}</td></tr>`).join('')}</tbody></table><p>连续 29 抽未获得稀有及以上天体，第 30 抽只从稀有及以上卡池按相对权重抽取；提前抽中则重置计数。单抽、十连、自动观测使用相同规则。</p><p>「第一束光」基础单抽概率为 0.00000001%（百亿分之一）。幸运升级与保底会改变实际概率，以本表为准。每次新发现获得 1 星尘，重复卡按微光至唯一分别获得 3 / 8 / 25 / 90 / 400 / 1,800 / 100,000 星尘。</p>`);
}
function showGuide() {
  showDialog('<h2>致第一次仰望的你。</h2><p>欢迎来到星隙档案。一款关于偶然、收集与星空的原创小小实验。全部观测免费，没有购买、充值或真实货币奖励。</p><ol class="guide-list"><li><strong>观测星空</strong>：点击「观测一次」或按空格键接收天体。「连续观测」一次抽取十张；自动观测可随时停止，切到后台会自动暂停。</li><li><strong>积攒星尘</strong>：新天体进入收藏，重复天体仍保留张数，并产出星尘。调谐观测仪可提升稀有卡权重，最多 10 级。</li><li><strong>收集星图</strong>：共 15 种原创天体、7 档稀有度。点击任意收藏查看故事与当前概率。</li><li><strong>等待奇迹</strong>：连续 29 抽未出稀有，第 30 抽必出稀有及以上。终极天体「第一束光」基础概率为百亿分之一。</li></ol><p>进度自动保存在当前浏览器的本地存储中；清理浏览器数据会删除进度。无账号、无服务器存档。画面中的宇宙气象为氛围展示，不影响概率。</p>');
}

element('draw-button').addEventListener('click', () => performDraw(1));
element('ten-button').addEventListener('click', () => performDraw(10));
element('auto-button').addEventListener('click', () => setAutomatic(!automatic));
element('upgrade-button').addEventListener('click', () => {
  if (busy || !upgrade(state)) return;
  persist();
  renderStats();
  notify(`调谐完成 · 幸运权重提升至 ${luck(state.level).toFixed(1)}×`);
  sound(2);
});
element('sound-button').addEventListener('click', () => { state.sound = !state.sound; persist(); renderStats(); if (state.sound) sound(0); });
element('collection-filter').addEventListener('change', renderCollection);
element('rules-button').addEventListener('click', showGuide);
element('odds-button').addEventListener('click', showOdds);
element('close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
element('collection-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-card]');
  if (!button) return;
  const card = CARDS.find(entry => entry.id === button.dataset.card);
  const cardCount = CARDS.filter(entry => entry.tier === card.tier).length;
  const chance = probabilities(state.level)[card.tier] / cardCount;
  showDialog(`<h2>${card.name}</h2><div class="detail-art">${art(card)}</div><p class="lore">${card.lore}</p><p class="detail-meta">${card.en} · ${TIERS[card.tier].name}<br>${state.collection[card.id] ? `已发现 ${numberFormat.format(state.collection[card.id])} 张` : '尚未发现 · 等待与你相遇'}<br>当前普通抽取概率 ${formatPercent(chance)} · 重复获得 ${numberFormat.format(TIERS[card.tier].dust)} 星尘</p>`);
});
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.repeat || dialog.open || automatic || ['INPUT','TEXTAREA','SELECT','BUTTON','A'].includes(document.activeElement?.tagName)) return;
  event.preventDefault();
  performDraw(1);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && automatic) { setAutomatic(false); notify('自动观测已暂停'); } });
window.addEventListener('pagehide', () => { setAutomatic(false); persist(); });
element('hero-card').innerHTML = hero(CARDS.find(card => card.id === state.last) || CARDS.find(card => card.id === 'ring'));
if (state.last) {
  element('discovery-state').textContent = '✧ 欢迎回到观测站';
  element('result-message').textContent = '你的星图已恢复。下一段故事，继续写。';
}
renderStats();
renderCollection();
persist();
