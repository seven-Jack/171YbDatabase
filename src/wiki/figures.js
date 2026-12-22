import { CORE_LEVELS } from '../data/catalog.js';
import { cascade, hyperfineWeight } from './d1.js';

// All time plots use the same 4-unit horizontal scale and unit vertical scale.
const x = t => 62 + 84 * t;
const y = p => 198 - 156 * p;
function trace(fn, end = 4) {
  return Array.from({length: 169}, (_, i) => {
    const t = end * i / 168;
    return (i ? 'L' : 'M') + x(t).toFixed(2) + ',' + y(fn(t)).toFixed(2);
  }).join('');
}

function axes(label, ticks, populationLabel = p => p) {
  return `<text class="quiet" x="62" y="22">${label}</text>
    <path d="M62 42H398M62 120H398M146 42V198M230 42V198M314 42V198M398 42V198" class="grid"/>
    <path d="M62 36V198H405" fill="none" stroke="var(--apple-label-2)"/>
    <g text-anchor="end">${[1, .5, 0].map(p =>
      `<text class="quiet" x="54" y="${y(p)+5}">${populationLabel(p)}</text>`).join('')}</g>
    <g text-anchor="middle">${ticks.map((tick,i) =>
      `<text class="quiet" x="${x(i)}" y="222">${tick}</text>`).join('')}</g>`;
}
const tauTicks = ['0', 'τ', '2τ', '3τ', '4τ'];
const colors = ['blue', 'orange', 'purple'];

// Wu et al., arXiv:2201.03540v1, supplement S2. The two groups describe
// departures from 75S, before any subsequent cascades or population return.
const nearbyRate = 3480;
const lowRate = 2200;
const totalRate = nearbyRate + lowRate;
const lifetimeUs = 1e6 / totalRate;
const nearbyFraction = nearbyRate / totalRate;
const nearbyPercent = Math.round(100 * nearbyFraction);
const lowPercent = Math.round(100 * lowRate / totalRate);

export const rydbergPicture = `
<figure class="wiki-demo wiki-rydberg-demo">
  <div class="split plots">
    <figure id="wikiRydbergLifetime">
      <figcaption class="wiki-rydberg-title"><b>图 8　寿命</b>　平均等多久？</figcaption>
      <svg viewBox="0 0 420 236" role="img" aria-label="在 75S 模型中，从未离开初态的原子数按指数下降，一个寿命后约剩 368 个">
        ${axes('从未离开 75S 的原子数', tauTicks, p => p === 1 ? '1,000' : p * 1000)}
        <path d="${trace(t => Math.exp(-t))}V198H62Z" fill="var(--apple-blue)" opacity=".10"/>
        <path d="${trace(t => Math.exp(-t))}" class="curve"/>
        <path id="wikiRydbergGuide" class="guide"/>
        <circle id="wikiRydbergDot" r="5" fill="var(--apple-blue)"/>
        <text x="382" y="77" text-anchor="end" class="label g" id="wikiRydbergStill"></text>
        <text x="382" y="105" text-anchor="end">τ ≈ ${Math.round(lifetimeUs)} μs</text>
      </svg>
    </figure>
    <figure id="wikiRydbergBranches">
      <figcaption class="wiki-rydberg-title"><b>图 9　分支比</b>　第一次去了哪里？</figcaption>
      <svg viewBox="0 0 420 236" role="img" aria-label="已离开 75S 的原子中，约 ${nearbyPercent}% 首先转移到邻近里德堡态，约 ${lowPercent}% 辐射到低能级">
        <path d="M117 117H143Q161 117 173 98L200 57H221" fill="none" stroke="var(--apple-orange)" stroke-width="4"/>
        <path d="M232 57l-14-7v14Z" fill="var(--apple-orange)"/>
        <path d="M117 117H143Q161 117 173 136L200 177H221" fill="none" stroke="var(--apple-purple)" stroke-width="3"/>
        <path d="M232 177l-14-7v14Z" fill="var(--apple-purple)"/>
        <circle cx="128" cy="117" r="6" fill="var(--apple-label)"/>
        <g text-anchor="middle">
          <text x="60" y="108">已离开 75S</text>
          <text x="60" y="136" class="label" id="wikiRydbergLeft"></text>
          <text x="324" y="33">邻近里德堡态</text>
          <text x="324" y="64" class="label o" id="wikiRydbergNearby"></text>
          <text x="324" y="88" class="quiet">黑体辐射诱导</text>
          <text x="324" y="153">低能级</text>
          <text x="324" y="184" class="label" style="fill:var(--apple-purple)" id="wikiRydbergLow"></text>
          <text x="324" y="208" class="quiet">自发辐射</text>
          <text x="162" y="54" class="label o">${nearbyPercent}%</text>
          <text x="162" y="187" class="label" style="fill:var(--apple-purple)">${lowPercent}%</text>
        </g>
      </svg>
    </figure>
  </div>
  <label class="wiki-wait">等待时间<input id="wikiRydbergWait" type="range" min="0" max="4" value="1" step="0.05"><output id="wikiRydbergTime" for="wikiRydbergWait"></output></label>
  <p class="insight" id="wikiRydbergCounts" role="status"></p>
  <figcaption class="wiki-rydberg-caption">
    <strong>图 8 和图 9 采用同一组 75S 理论速率。</strong>
    黑体辐射诱导的转移率（${nearbyRate.toLocaleString('en-US')} s⁻¹）与向低能级的自发辐射率（${lowRate.toLocaleString('en-US')} s⁻¹）相加，得到总离开速率 Γ = ${totalRate.toLocaleString('en-US')} s⁻¹。
    <br><strong>寿命（图 8）</strong> 取总速率的倒数，τ = 1 / Γ = 1 / (${totalRate.toLocaleString('en-US')} s⁻¹) ≈ ${Math.round(lifetimeUs)} μs。
    <br><strong>分支比（图 9）</strong> 各通道速率除以同一个 Γ。邻近里德堡态为 ${nearbyRate.toLocaleString('en-US')} / ${totalRate.toLocaleString('en-US')} ≈ ${nearbyPercent}%，低能级为 ${lowRate.toLocaleString('en-US')} / ${totalRate.toLocaleString('en-US')} ≈ ${lowPercent}%。
    <br><a href="https://arxiv.org/pdf/2201.03540v1#page=9">Wu 等（2022），补充材料 S2，图 S5(a)，第 9 页</a>
  </figcaption>
</figure>`;

export function initRydbergPicture(root) {
  const select = name => root.querySelector('#wikiRydberg' + name);
  const slider = select('Wait');
  const update = () => {
    const t = slider.valueAsNumber;
    const survival = Math.exp(-t);
    const still = Math.round(1000 * survival);
    const left = 1000 - still;
    // Round once per split so the displayed groups always add up to 1,000.
    const nearby = Math.round(left * nearbyFraction);
    const low = left - nearby;
    select('Time').textContent = `${t.toFixed(2)} τ ≈ ${Math.round(t * lifetimeUs)} μs`;
    select('Dot').setAttribute('cx', x(t));
    select('Dot').setAttribute('cy', y(survival));
    select('Guide').setAttribute('d', `M62 ${y(survival)}H${x(t)}V198`);
    select('Still').textContent = `剩余 ${still} 个`;
    select('Left').textContent = `${left} 个`;
    select('Nearby').textContent = `${nearby} 个`;
    select('Low').textContent = `${low} 个`;
    select('Counts').textContent = left === 0
      ? '计时开始，1,000 个原子都在 75S。'
      : `预计有 ${still} 个原子从未离开 75S。已离开的 ${left} 个中，${nearby} 个先到邻近里德堡态，${low} 个先到低能级。`;
  };
  slider.addEventListener('input', update);
  update();
}

// Keep the atlas energy order and give the Rydberg levels their own column.
const atlasLevelRows = {
  '³S₁': 163, '¹P₁': 211, '³D₁': 220,
  '³P₂': 239, '³P₁': 260, '³P₀': 281, '¹S₀': 325,
};

export const rydbergJumpSequence = `
<figure class="wiki-figure" id="wikiRydbergJumpSequence">
  <div class="wiki-rydberg-atlas">
  <svg viewBox="0 0 510 340" role="img" aria-labelledby="wiki75PathsTitle wiki75PathsDescription">
    <title id="wiki75PathsTitle">Yb 75S 到 ³P₀ 的两条衰变路径</title>
    <desc id="wiki75PathsDescription">前三列为 ¹P 系列、低能偶宇称态和 ³P 系列，最右一列是里德堡态 75S。紫色箭头从 75S 直接到 6s6p ³P₀。绿色箭头从 75S 依次经过 6s7p ³P₁、6s7s ³S₁，再到达同一个 ³P₀ 末态。能级间距仅作示意。</desc>
    <defs>
      <path id="wiki75LevelBar" d="M0 0H84" stroke="currentColor" stroke-width="2.5"/>
      <marker id="wiki75DirectArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
        <path d="M0 0L10 5L0 10Z" fill="var(--apple-purple)"/>
      </marker>
      <marker id="wiki75CascadeArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
        <path d="M0 0L10 5L0 10Z" fill="var(--wiki-cascade-color)"/>
      </marker>
    </defs>
    <g class="wiki-rydberg-columns" text-anchor="middle">
      <text x="55" y="22">¹P 系列</text>
      <text x="170" y="22">偶宇称</text>
      <text x="294" y="22">³P 系列</text>
      <text x="444" y="22">里德堡态</text>
    </g>
    <g class="wiki-rydberg-levels" text-anchor="middle">
      ${CORE_LEVELS.filter(({ term }) => Object.hasOwn(atlasLevelRows, term)).map(({ term, config, parity }) => {
        const x = term === '¹P₁' ? 55 : parity === 'even' ? 170 : 294;
        const y = atlasLevelRows[term];
        const tripletP = config === '6s6p' && term.startsWith('³P');
        const label = tripletP ? term : `${config} ${term}`;
        const labelX = tripletP ? 382 : term === '³D₁' ? 155 : x;
        const labelY = tripletP ? y + 6 : y - 9;
        return `<g data-atlas-level="${term}"${term === '³P₀' || term === '³S₁' ? ' class="on-path"' : ''}>
          <use href="#wiki75LevelBar" x="${x - 42}" y="${y}"/>
          <text x="${labelX}" y="${labelY}"${tripletP ? ' text-anchor="start"' : ''}>${label}</text>
        </g>`;
      }).join('')}
      <text x="336" y="225" text-anchor="end">6s6p</text>
      <g class="on-path">
        <use href="#wiki75LevelBar" x="402" y="55"/>
        <text x="444" y="46">6s75s ³S₁</text>
        <use href="#wiki75LevelBar" x="252" y="127"/>
        <text x="320" y="118" text-anchor="end">6s7p ³P₁</text>
      </g>
    </g>
    <line x1="482" y1="55" x2="334" y2="280" stroke="var(--apple-purple)" stroke-width="2.5" marker-end="url(#wiki75DirectArrow)"/>
    <g fill="none" stroke="var(--wiki-cascade-color)" stroke-width="2.5" marker-end="url(#wiki75CascadeArrow)">
      <path d="M407 57L326 125"/>
      <path d="M326 129L201 161"/>
      <line x1="210" y1="163" x2="256" y2="280"/>
    </g>
    <g class="wiki-rydberg-jump-labels">
      <text x="430" y="196" style="color:var(--apple-purple)">直接</text>
      <g style="color:var(--wiki-cascade-color)">
        <text x="370" y="120">级联 ①</text>
        <text x="270" y="172">②</text>
        <text x="190" y="248">③</text>
      </g>
    </g>
  </svg>
  </div>
  <figcaption><b>图 10.</b> 紫色为 75S → ³P₀ 的直接跃迁；绿色为经 6s7s ³S₁ 的一条代表性三步级联（6s75s ³S₁ → 6s7p ³P₁ → 6s7s ³S₁ → ³P₀），其中 6s7p ³P₁ 为示意例。箭头只表示顺序，不标数值；来源未给出这条绿色路径的独立分支。灰色能级用于对照主图，能级间距仅作示意。<sup><a href="#wikiRef11">[11]</a></sup></figcaption>
</figure>`;

export const firstJump = `
<figure id="wikiD1Example" class="wiki-example">
<div class="wiki-demo">
<div class="split plots">
  <svg viewBox="0 0 420 238" role="img" aria-label="从三重 D 一态到三个三重 P 态的首跳分支，能级间距不按比例">
    <g text-anchor="middle">
      <text class="label" x="210" y="26">6s5d ³D₁</text>
      <path d="M145 36H275" stroke="var(--apple-label)" stroke-width="3"/>
      ${[0,1,2].map(j => {
        const cx = 70 + 140*j, cy = 176 - j*24;
        const dx = 102*(j-1), dy = cy - 50;
        return `<g style="color:var(--apple-${colors[j]})">
          <g transform="translate(${cx} ${cy-6}) rotate(${-Math.atan2(dx,dy)*180/Math.PI})">
            <path d="M0 -10V-${Math.hypot(dx,dy)}" stroke="currentColor" stroke-width="3"/>
            <path d="M0 0l-6-14h12Z" fill="currentColor"/>
          </g>
          <path d="M${cx-56} ${cy}h112" stroke="var(--apple-label)" stroke-width="2"/>
          <text class="label" x="${cx}" y="${cy+25}">${['³P₀','³P₁','³P₂'][j]}</text>
          <text class="series" id="wikiBeta${j}" x="${cx}" y="${cy+49}"></text>
          <text class="series" x="${[93,232,329][j]}" y="${[97,97,77][j]}">${['A₀','A₁','A₂'][j]}</text>
        </g>`;
      }).join('')}
    </g>
  </svg>
  <svg viewBox="0 0 420 238" role="img" aria-label="三重 D 一态剩余布居随时间指数衰减，一个寿命时剩余百分之三十六点八">
    ${axes('³D₁ 剩余布居',tauTicks,p => p*100+'%')}
    <path d="${trace(t=>Math.exp(-t))}" class="curve"/>
    <path id="wikiSurvivalGuide" class="guide"/>
    <circle id="wikiSurvivalDot" r="5" fill="var(--apple-blue)"/>
    <text id="wikiSurvivalLabel" x="380" y="80" text-anchor="end" class="label g"></text>
  </svg>
</div>
<label class="wiki-wait">等待时间<input id="wikiWait" type="range" min="0" max="4" value="1" step="0.05"><output id="wikiTime" for="wikiWait"></output></label>
<p id="wikiCounts" class="insight" aria-live="polite"></p>
</div>
<figcaption><b>图 1.</b> 拖动滑块，比较 ³D₁ 的剩余布居和累计首跳次数。箭头表示三条低能 E1 通道，能级间距仅作示意。<a href="#lifetime-yb171-6s5d-3d1">查阅寿命与分支来源</a></figcaption>
</figure>`;

export function waitingTimeDiagram(lifetimeNs) {
  const stillWaiting = Math.round(1000 / Math.E);
  // Order the atoms by their waiting times, with the longest waits at the bottom.
  const exampleRank = .6;
  const exampleWait = -Math.log(exampleRank);
  const rowY = y(exampleRank);
  const columnY = y(1 / Math.E);
  return `
<figure class="wiki-figure wiki-waiting-diagram">
  <svg viewBox="0 0 420 252" role="img" aria-labelledby="wikiWaitingPlotTitle wikiWaitingPlotDescription">
    <title id="wikiWaitingPlotTitle">同一群原子的等待时间与剩余数量</title>
    <desc id="wikiWaitingPlotDescription">示意 1,000 个原子按等待时间从长到短由下往上排列。蓝色横线表示其中一个原子等了约 ${Math.round(exampleWait * lifetimeNs)} 纳秒。橙色竖线表示经过 ${lifetimeNs} 纳秒后，约有 ${stillWaiting} 个原子仍在等待。</desc>
    ${axes('仍在 ³D₁ 的原子数', [0, 1, 2, 3, 4].map(t => t * lifetimeNs), p => p === 1 ? '1,000' : p * 1000)}
    <path d="${trace(t => Math.exp(-t))}V198H62Z" fill="var(--apple-blue)" opacity=".14"/>
    <path d="${trace(t => Math.exp(-t))}" class="curve"/>
    <path d="M62 ${columnY}H${x(1)}" class="guide"/>
    <path d="M62 ${rowY}H${x(exampleWait)}" stroke="var(--apple-blue)" stroke-width="4"/>
    <circle cx="${x(exampleWait)}" cy="${rowY}" r="4" fill="var(--apple-blue)"/>
    <path d="M${x(exampleWait)+4} ${rowY-4}L141 77H155" fill="none" stroke="var(--apple-blue)"/>
    <text x="162" y="82" class="g">一个原子等了约 ${Math.round(exampleWait * lifetimeNs)} ns</text>
    <path d="M${x(1)} ${columnY}V198" stroke="var(--apple-orange)" stroke-width="4"/>
    <circle cx="${x(1)}" cy="${columnY}" r="4" fill="var(--apple-orange)"/>
    <path d="M${x(1)+5} ${columnY}H168" stroke="var(--apple-orange)"/>
    <text x="176" y="${columnY+5}" class="o">这时约有 ${stillWaiting} 个还在等</text>
    <text x="398" y="245" text-anchor="end" class="quiet">经过的时间（ns）</text>
  </svg>
  <figcaption>等得久的原子排在下方。横线的长度是单个原子的等待时间，竖线的高度是该时刻仍在等待的原子数。</figcaption>
</figure>`;
}

export const density = `
<figure class="wiki-figure">
<svg viewBox="0 0 420 240" role="img" aria-label="归一化时间上的首次衰变概率密度，阴影面积为一个寿命内已经衰变的概率">
  ${axes('首次衰变概率密度 × τ',tauTicks)}
  <path d="${trace(t=>Math.exp(-t),1)}V198H62Z" fill="var(--apple-blue)" opacity=".19"/>
  <path d="${trace(t=>Math.exp(-t))}" class="curve"/>
  <path d="M146 141V198" class="guide"/>
  <path d="M112 156L197 83H224" stroke="var(--apple-label-2)" fill="none"/>
  <text x="232" y="88" class="g">面积约 63.2%</text>
</svg>
<figcaption><b>图 2.</b> 横轴以 τ 为单位。曲线下的总面积为 1，阴影表示在 τ 以内发生首次衰变的概率。图 1 的纵轴表示剩余概率，这里要对密度积分才得到概率。</figcaption>
</figure>`;

export function hyperfineDiagram() {
  const line = (Fi, Ff, start, end) => {
    const weight = hyperfineWeight(Fi, 2, Ff);
    if (weight < 1e-10) return '';
    const angle = -Math.atan2(end-start, 97)*180/Math.PI;
    const color = Fi === .5 ? 'blue' : 'orange';
    return `<g style="color:var(--apple-${color})">
      <g transform="translate(${end} 161) rotate(${angle})">
        <path d="M0 -9V-${Math.hypot(end-start,97)}" stroke="currentColor" stroke-width="2.5"/>
        <path d="M0 0l-5-12h10Z" fill="currentColor"/>
      </g>
      <text class="series" x="${(start+end)/2+(end===start?32:-31)}" y="116">${Math.round(weight*100)}%</text></g>`;
  };
  return `<figure class="wiki-figure">
  <svg viewBox="0 0 420 214" role="img" aria-label="在到达三重 P 二态的条件下，初始 F 为二分之一时只能到 F 为二分之三，初始 F 为二分之三时还可到 F 为二分之五。">
    <g text-anchor="middle">
    <text x="107" y="40">³D₁　F = 1/2</text><text x="309" y="40">³D₁　F = 3/2</text>
    <path d="M36 53h142M238 53h142M36 169h142M238 169h142" stroke="var(--apple-label)" stroke-width="2"/>
    ${line(.5,1.5,87,87)}${line(1.5,1.5,270,144)}${line(1.5,2.5,307,307)}
    <text x="107" y="194">³P₂　F = 3/2</text><text x="309" y="194">³P₂　F = 5/2</text>
    </g>
  </svg>
  <figcaption><b>图 5.</b> 已知首跳进入 ³P₂，按初态 <i>F</i> 分别归一化。图中省略超精细能量差。左上到右下需要 Δ<i>F</i> = 2，E1 禁止。</figcaption>
  </figure>`;
}

export function cascadeDiagram(tauD, tauP) {
  const peakTime = Math.log(tauP/tauD) / (1/tauD - 1/tauP);
  const peak = cascade(peakTime, tauD, tauP);
  return `<figure class="wiki-example">
  <div class="split wiki-cascade">
  <svg viewBox="0 0 420 242" role="img" aria-label="用 1389 纳米脉冲从三重 P 零制备三重 D 一，经三重 P 一发出 556 纳米光子返回基态">
    <path d="M122 26H270M15 131H127M213 107H337M213 209H337" stroke="var(--apple-label)" stroke-width="2"/>
    <g text-anchor="middle"><text x="196" y="19">³D₁</text><text x="70" y="154">³P₀</text><text x="359" y="112">³P₁</text><text x="359" y="214">¹S₀</text></g>
    <path d="M77 123L149 43" fill="none" stroke="var(--apple-purple)" stroke-width="2.5"/>
    <path d="M157 33l-15 8 9 7Z" fill="var(--apple-purple)"/>
    <text x="12" y="61">1389 nm</text><text class="quiet" x="18" y="82">制备</text>
    <path d="M220 34L262 90" stroke="var(--apple-blue)" stroke-width="3"/><path d="M270 101l-14-9 10-7Z" fill="var(--apple-blue)"/>
    <text x="270" y="64" class="g">首跳 β₁</text>
    <path d="M270 115V190" stroke="var(--apple-orange)" stroke-width="3"/><path d="M270 202l-6-14h12Z" fill="var(--apple-orange)"/>
    <text class="o" x="284" y="150">556 nm</text><text x="284" y="172" class="quiet">探测荧光</text>
  </svg>
  <svg viewBox="0 0 420 242" role="img" aria-label="三重 D 一态布居持续下降。归一化的 556 纳米荧光先上升后衰减。">
    ${axes('相对强度', ['0','1','2','3','4'])}
    <path class="curve" d="${trace(t=>Math.exp(-1000*t/tauD))}"/>
    <path class="curve fluorescence" d="${trace(t=>cascade(1000*t,tauD,tauP)/peak)}"/>
    <circle cx="${x(peakTime/1000)}" cy="42" r="4" fill="var(--apple-orange)"/>
    <text class="o" x="169" y="66">556 nm 荧光</text><text class="g" x="169" y="94">³D₁ 布居</text>
    <text class="quiet" x="302" y="21">时间（μs）</text>
  </svg></div>
  <svg class="wiki-clock" viewBox="0 0 420 103" role="img" aria-label="1389 纳米制备脉冲结束后开始计时，记录 556 纳米光子的到达时间">
    <text x="69" y="18" text-anchor="middle">制备脉冲</text>
    <text x="271" y="18" text-anchor="middle" class="o">记录 556 nm 光子到达时间</text>
    <path d="M16 62H403" stroke="var(--apple-label-2)"/>
    <path d="M410 62l-10-5v10Z" fill="var(--apple-label-2)"/>
    <path d="M42 62V31H109V62" fill="var(--apple-blue-tint)" stroke="var(--apple-purple)" stroke-width="2"/>
    <path d="M109 23V77" class="guide"/>
    <path d="M111 44H389M111 38V50M389 38V50" stroke="var(--apple-orange)" stroke-width="2"/>
    <text x="109" y="95" text-anchor="middle">t = 0</text>
    <text x="404" y="89" text-anchor="end" class="quiet">时间 t</text>
  </svg>
  <figcaption><b>图 6.</b> 以短脉冲结束为时间零点。用 τ<sub>D</sub> = ${tauD} ns、τ<sub>P</sub> = ${tauP} ns 绘制理想曲线，各自按峰值归一化。荧光在约 ${Math.round(peakTime)} ns 达峰，峰值时刻与 ³D₁ 寿命不同。<sup><a href="#wikiRef1">[1]</a></sup></figcaption>
  </figure>`;
}

export function initFirstJump(root, {lines, lifetime}) {
  const select = name => root.querySelector('#wiki'+name);
  for (const {J, branch} of lines) {
    select('Beta'+J).textContent = Number((100 * branch.value).toPrecision(3)) + '%';
  }
  const slider = select('Wait');
  const update = () => {
    const t = slider.valueAsNumber;
    const survival = Math.exp(-t);
    const left = 1000 * (1-survival);
    select('Time').textContent = `${t.toFixed(2)} τ ≈ ${Math.round(t*lifetime.value)} ns`;
    select('SurvivalLabel').textContent = `剩余 ${(100 * survival).toFixed(1)}%`;
    select('SurvivalGuide').setAttribute('d', `M62 ${y(survival)}H${x(t)}V198`);
    select('SurvivalDot').setAttribute('cx', x(t));
    select('SurvivalDot').setAttribute('cy', y(survival));
    select('Counts').textContent = `若起初有 1,000 个原子，预计约有 ${Math.round(1000*survival)} 个仍在 ³D₁。已离开的 ${Math.round(left)} 个中，约有 ${Math.round(left*lines[0].branch.value)} 个首次跃迁到 ³P₀。`;
  };
  slider.addEventListener('input', update);
  update();
}
