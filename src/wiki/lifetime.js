import { getQuantity } from '../data/catalog.js';
import { C, EA0, EPS0, HBAR } from '../physics/constants.js';
import { getDecayRecord } from '../data/decay.js';
import { formatDecayBranch } from '../ui/decay-details.js';

// Static article markup with MathML equations and local diagrams.
const article = String.raw`
<header class="docs-article docs-page-heading" id="wikiIntro">
<h1 class="section-title" id="wikiLifetimeTitle">原子寿命与分支比</h1>
<p class="docs-lead">从跃迁矩阵元求 ¹⁷¹Yb 的寿命与分支比，沿 RydCalc 追踪计算，并与实验中的返回布居和末态读出对照。</p>
</header>
<nav class="wiki-contents" aria-labelledby="wikiContentsTitle">
<h2 id="wikiContentsTitle">目录</h2>
<ol>
<li><a href="#wikiTheory">理论推导</a>
  <ol>
    <li><a href="#wikiDerive">寿命与分支比</a></li>
    <li><a href="#wikiRate">自发辐射与 Einstein A 系数</a></li>
    <li><a href="#wikiDipole">电偶极矩阵元</a></li>
    <li><a href="#wikiYb">低激发态</a></li>
    <li><a href="#wikiRydberg">里德堡态的自发辐射</a></li>
    <li><a href="#wikiThermal">黑体辐射与有限温度寿命</a></li>
  </ol>
</li>
<li><a href="#wikiCompute">RydCalc 实现</a>
  <ol>
    <li><a href="#wikiCodeStates">态与能量</a></li>
    <li><a href="#wikiCodeRates">矩阵元和单通道速率</a></li>
    <li><a href="#wikiCodeTotal">末态枚举与总率</a></li>
  </ol>
</li>
<li><a href="#wikiExperiment">实验测量</a>
  <ol>
    <li><a href="#wikiMeasureLifetime">寿命测量</a></li>
    <li><a href="#wikiMeasureBranches">分支比测量</a></li>
    <li><a href="#wikiCompare">理论、代码与实验对照</a></li>
  </ol>
</li>
</ol>
</nav>
<section class="wiki-chapter" id="wikiTheory">
<h2>理论推导</h2>
<section class="wiki-module" id="wikiDerive">
<h3>寿命与分支比</h3>
<h4 id="wikiLifetimeMeaning">一、以 ¹⁷¹Yb 的 ³D₁ 为例</h4>
<p>设每次实验都把一个 ¹⁷¹Yb 原子制备在 6s5d ³D₁，关掉制备光后让它自由衰变。图 1 画出三条低能电偶极（E1）通道，分别通往 ³P₀、³P₁ 和 ³P₂。</p>
<dl class="wiki-meaning">
  <dt>寿命 · 平均等多久</dt>
  <dd>从制备完成起计时，记录原子第一次离开 ³D₁ 的时刻。大量重复实验的平均等待时间就是寿命。本站采用的文献汇编值为 <strong id="wikiD1Lifetime"></strong>。<sup><a href="#wikiRef1">[1]</a></sup></dd>
  <dt>分支比 · 第一次去了哪里</dt>
  <dd>在三条低能 E1 通道中，分别统计首跳落入每个 ³P<sub>J</sub> 能级的比例。表中是弱场下的电子 <i>J</i> 级理论分支，已对末态超精细分量和磁子态求和。<sup><a href="#wikiRef1">[1]</a> <a href="#wikiRef2">[2]</a></sup></dd>
</dl>
<figure class="wiki-figure" id="wikiD1Example">
<svg viewBox="0 0 420 171" role="img" aria-label="三重 D 一态分别跃迁到三重 P 零、一、二态，绘图不按能量比例">
<path d="M156 28h108M24 142h100M160 124h100M297 106h100" stroke="var(--apple-label)" stroke-width="2"/>
<text x="210" y="19" text-anchor="middle">³D₁</text>
<path d="M182 38L79 128M210 38v68M239 38l102 56" stroke="var(--apple-blue)" stroke-width="2" fill="none"/>
<path d="M69 136l5-14 8 10ZM210 119l-7-13h14ZM352 100l-10-12-6 11Z" fill="var(--apple-blue)"/>
<g text-anchor="middle"><text x="74" y="165">³P₀</text><text x="210" y="146">³P₁</text><text x="347" y="128">³P₂</text></g>
</svg>
<figcaption><b>图 1.</b> ¹⁷¹Yb 的 ³D₁ 首跳到 ³P₀、³P₁ 或 ³P₂。能级间距仅作示意。<a href="#lifetime-yb171-6s5d-3d1">查阅寿命、理论分支和来源</a>。</figcaption>
</figure>
<table class="wiki-table wiki-branch-table"><caption>³D₁ 的低能 E1 理论分支</caption><thead><tr><th scope="col">末态</th><th scope="col">分支比</th></tr></thead><tbody id="wikiD1Branches"></tbody></table>
<p>³P₁ 还可以继续衰变到 ¹S₀。若一个原子经过 ³D₁ → ³P₁ → ¹S₀，首次衰变应记入 ³P₁ 分支。只看最后一次读出，可能错过中间这一步。</p>

<h4>二、跃迁速率与短时间概率</h4>
<p>设原子仍在初态 <i>i</i>，在接下来很短的时间 d<i>t</i> 内通过通道 <i>f</i> 离开的概率约为 <i>A</i><sub>if</sub> d<i>t</i>。速率 <i>A</i><sub>if</sub> 用 s⁻¹ 表示，乘以时间才得到概率。</p>
<p>用一个假设的双通道原子做手算。令 <i>A</i><sub>1</sub> = 2 μs⁻¹、<i>A</i><sub>2</sub> = 1 μs⁻¹。在 1 ns 内，仍在初态的原子沿两条通道离开的概率分别约为 0.2% 和 0.1%。若此刻有 3000 个原子还在初态，预计分别有 6 个和 3 个离开。</p>

<h4>三、各通道怎样加成总速率</h4>
<p>每个原子的第一次跃迁只走一条通道，因而可以把这些互斥事件的概率相加。总离开率为 Γ<sub>i</sub> = ∑<sub>f</sub> <i>A</i><sub>if</sub>。双通道例子中 Γ<sub>i</sub> = 3 μs⁻¹，在 1 ns 内离开初态的概率约为 0.3%。短时间近似要求 Γ<sub>i</sub> d<i>t</i> ≪ 1。</p>

<h4>四、剩余布居为什么按指数下降</h4>
<p>令 <i>P</i><sub>i</sub>(<i>t</i>) 为时刻 <i>t</i> 仍在初态的概率。随着原子离开，下一小段时间能发生跃迁的原子也变少。若起初有 3000 个原子，时刻 <i>t</i> 只剩 1500 个，那么此后 1 ns 内走通道 1 的预计数量是 1500 × 0.002 = 3。相对于最初的 3000 个原子，这个概率就是 0.5 × 0.002。</p>
<p>一般地，先以概率 <i>P</i><sub>i</sub>(<i>t</i>) 留到时刻 <i>t</i>，再以条件概率 <i>A</i><sub>if</sub> d<i>t</i> 离开。假设速率恒定、没有驱动或回流，初态概率在 d<i>t</i> 内减少约 <i>P</i><sub>i</sub>(<i>t</i>)Γ<sub>i</sub> d<i>t</i>。除以 d<i>t</i> 并取极限，得到速率方程。再分离变量，对 d<i>P</i><sub>i</sub>/<i>P</i><sub>i</sub> = −Γ<sub>i</sub> d<i>t</i> 积分。</p>
<div class="eq wiki-numbered" id="wikiEq1"><math display="block" title="\begin{aligned}\Gamma_i&amp;=\sum_f A_{if},\qquad \dot P_i=-\Gamma_iP_i,\\ P_i(0)&amp;=1\quad\Rightarrow\quad P_i(t)=e^{-\Gamma_i t}.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><munder><mo>∑</mo><mi>f</mi></munder><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo separator="true">,</mo><mspace width="2em"/><msub><mover accent="true"><mi>P</mi><mo>˙</mo></mover><mi>i</mi></msub><mo>=</mo><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><msub><mi>P</mi><mi>i</mi></msub><mo separator="true">,</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mn>0</mn><mo stretchy="false">)</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mn>1</mn><mspace width="1em"/><mo>⇒</mo><mspace width="1em"/><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo>=</mo><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>t</mi></mrow></msup><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math><a class="wiki-eqno" href="#wikiEq1" aria-label="公式 1">(1)</a></div>

<h4>五、寿命是平均等待时间</h4>
<p>到 <i>t</i> 为止已经衰变的概率是 1 − <i>P</i><sub>i</sub>(<i>t</i>)。对时间求导，得到首次衰变的时间概率密度 −<i>P</i>′<sub>i</sub>(<i>t</i>)。把等待时间 <i>t</i> 乘以这个密度并积分，得到平均值。</p>
<div class="eq wiki-numbered" id="wikiEq2"><math display="block" title="\tau_i=\int_0^\infty t\,\Gamma_i e^{-\Gamma_it}\,dt=1/\Gamma_i."><mrow><msub><mi>τ</mi><mi>i</mi></msub><mo>=</mo><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><mi>t</mi><mtext> </mtext><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>t</mi></mrow></msup><mtext> </mtext><mi>d</mi><mi>t</mi><mo>=</mo><mn>1</mn><mi mathvariant="normal">/</mi><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq2" aria-label="公式 2">(2)</a></div>
<p>分部积分时，边界项 [−<i>t</i>e<sup>−Γ<sub>i</sub><i>t</i></sup>]<sub>0</sub><sup>∞</sup> 为零，剩下的积分是 ∫<sub>0</sub><sup>∞</sup> <i>P</i><sub>i</sub>(<i>t</i>) d<i>t</i> = 1/Γ<sub>i</sub>。因此，等到平均等待时间 τ<sub>i</sub> 时，初态还剩 1/e ≈ 36.8%。剩余 50% 的时间是半衰期 <i>t</i><sub>1/2</sub> = τ<sub>i</sub> ln 2。</p>

<h4>六、分支比是首跳通道的概率</h4>
<p>任意时刻经通道 <i>f</i> 离开的概率密度为 <i>P</i><sub>i</sub>(<i>t</i>)<i>A</i><sub>if</sub>。把所有等待时间的贡献相加。</p>
<div class="eq wiki-numbered" id="wikiEq3"><math display="block" title="\beta_{if}=\int_0^\infty A_{if} P_i(t)\,dt=A_{if}/\Gamma_i."><mrow><msub><mi>β</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mtext> </mtext><mi>d</mi><mi>t</mi><mo>=</mo><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mi mathvariant="normal">/</mi><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq3" aria-label="公式 3">(3)</a></div>
<p>合并几个末态时，先对组内速率求和，再除以同一个总速率。若实验获得同一初态、同一条件下的总寿命和分支比，也可以反推出绝对分通道速率 <i>A</i><sub>if</sub> = β<sub>if</sub>/τ<sub>i</sub>。</p>

<h4>七、双通道算例</h4>
<p>对于前面的假设速率，Γ<sub>i</sub> = 3 μs⁻¹，τ<sub>i</sub> ≈ 333 ns。两个分支比是 2/3 和 1/3。两条速率一起加倍，寿命减半而分支比保持 2∶1。若总速率仍为 3 μs⁻¹、两支各分到 1.5 μs⁻¹，寿命保持原值而分支比变为 1∶1。</p>
<figure class="wiki-example" aria-labelledby="wikiDemoCaption">
<figcaption id="wikiDemoCaption"><b>图 2.</b> 切换速率，比较剩余布居与分支比。蓝点对应 <i>t</i> = τ，此时初态剩余 1/e。</figcaption>
<div class="wiki-demo">
<div class="switch">
  <div class="segments" role="group" aria-label="选择两条通道的速率">
    <button type="button" aria-pressed="true">初始速率</button>
    <button type="button" aria-pressed="false">两路都加倍</button>
    <button type="button" aria-pressed="false">总率不变，平分</button>
  </div>
  <small>假设速率 · 单位 μs⁻¹</small>
</div>
<div class="split plots">
<figure>
<div class="ruler"><b>去哪里？</b><output id="wikiSum">Γ = 2 + 1 = 3 μs⁻¹</output></div>
<svg viewBox="0 0 450 243" role="img" aria-label="一个激发态沿两条不同的跃迁通道落入两个末态。">
<path stroke="var(--apple-label)" stroke-width="3" d="M139 45H311M27 175H177M273 175H423"/>
<text x="225" y="29" text-anchor="middle">激发态 i</text>
<circle cx="225" cy="45" r="6" fill="var(--apple-label)"/>
<g stroke-linecap="round" fill="none"><path id="wikiA1" stroke="var(--apple-blue)" stroke-width="5" d="M210 55L111 160"/><path id="wikiA2" stroke="var(--apple-orange)" stroke-width="2.5" d="M240 55L339 160"/></g>
<path fill="var(--apple-blue)" d="M101 171l7-21 13 12Z"/><path fill="var(--apple-orange)" d="M349 171l-7-21-13 12Z"/>
<text id="wikiRate1" class="mathlabel g" text-anchor="middle" x="91" y="100">A₁ = 2</text><text id="wikiRate2" text-anchor="middle" class="mathlabel o" x="359" y="100">A₂ = 1</text>
<g text-anchor="middle"><text x="102" y="201">末态 1</text><text x="348" y="201">末态 2</text>
<text class="label g" id="wikiB1" x="102" y="228">66.7%</text><text class="label o" id="wikiB2" x="348" y="228">33.3%</text></g>
</svg>
</figure>
<figure>
<div class="ruler"><b>等多久？</b><output id="wikiLife">τ = 0.333 μs</output></div>
<svg viewBox="0 0 450 243" role="img" aria-label="初态剩余概率随时间指数衰减。一个寿命后剩余约百分之三十六点八。">
<g stroke="var(--apple-separator-strong)" stroke-dasharray="3 5"><path d="M60 37H423M60 117H423M151 37V197M241 37V197M332 37V197M423 37V197"/></g>
<path d="M60 31V197H430" stroke="var(--apple-label-2)" fill="none"/>
<text x="60" y="21" class="quiet">初态剩余概率</text>
<g text-anchor="end"><text class="quiet" x="51" y="43">100%</text><text class="quiet" x="51" y="122">50%</text><text class="g" x="51" y="150">36.8%</text><text class="quiet" x="51" y="201">0</text></g>
<g text-anchor="middle"><text class="quiet" x="60" y="218">0</text><text class="quiet" x="151" y="218">0.3</text><text class="quiet" x="241" y="218">0.6</text><text class="quiet" x="332" y="218">0.9</text><text class="quiet" x="423" y="218">1.2</text></g>
<text class="quiet" x="242" y="239" text-anchor="middle">时间 t（μs）</text>
<path id="wikiShade" fill="var(--apple-blue)" opacity=".09"/><path id="wikiRef" fill="none" stroke="var(--apple-label-2)" stroke-width="2" stroke-dasharray="5 5"/>
<path id="wikiCurve" stroke="var(--apple-blue)" fill="none" stroke-width="3.3"/>
<path id="wikiMarks" stroke="var(--apple-blue)" fill="none" stroke-width="1.7" stroke-dasharray="5 4"/>
<circle id="wikiDot" r="5.6" fill="var(--apple-blue)" stroke="var(--apple-surface)" stroke-width="2"/>
<text id="wikiTau" y="185" class="mathlabel g">τ</text><text x="280" y="80" class="mathlabel">P(t) = e<tspan dy="-8" font-size="14">−Γt</tspan></text>
</svg>
</figure>
</div>
<div class="insight" role="status" id="wikiConclusion"></div>
</div>
</figure>
<p>若两个末态均稳定，其布居等于已衰变的总比例 1 − <i>P</i><sub>i</sub>(<i>t</i>) 乘以各自的分支比。当 <i>t</i> = τ<sub>i</sub> 时，初态还有约 36.8%，两个末态分别积累约 42.1% 和 21.1%，三者合计 100%。</p>

<h4>八、从寿命到自然线宽</h4>
<p>在下态稳定、没有额外退相干的孤立谱线上，激发态布居按 e<sup>−Γ<sub>i</sub><i>t</i></sup> 衰减，而振幅按 e<sup>−Γ<sub>i</sub><i>t</i>/2</sup> 衰减。光学相干由上下态振幅的乘积决定，因此也以 Γ<sub>i</sub>/2 衰减。</p>
<p>对这个指数衰减的光学振荡做傅里叶变换，谱线呈洛伦兹线型。以角频率 ω 为横轴，两个半高点分别位于中心频率 ω<sub>0</sub> 的两侧，距中心均为 Γ<sub>i</sub>/2。全宽为 Γ<sub>i</sub>，再用 ω = 2πν 换算成 Hz。</p>
<div class="eq"><math display="block" title="\Delta\nu_{\mathrm{FWHM}}=\frac{\Gamma_i}{2\pi}=\frac{1}{2\pi\tau_i}."><mrow><mi mathvariant="normal">Δ</mi><msub><mi>ν</mi><mrow><mi mathvariant="normal">F</mi><mi mathvariant="normal">W</mi><mi mathvariant="normal">H</mi><mi mathvariant="normal">M</mi></mrow></msub><mo>=</mo><mfrac><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mrow><mn>2</mn><mi>π</mi></mrow></mfrac><mo>=</mo><mfrac><mn>1</mn><mrow><mn>2</mn><mi>π</mi><msub><mi>τ</mi><mi>i</mi></msub></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<details><summary>洛伦兹线型和半高点</summary>
<div class="eq"><math display="block" title="\begin{aligned} I(\omega)&amp;\propto \left|\int_0^\infty e^{-\Gamma_i t/2}e^{i(\omega-\omega_0)t}\,dt\right|^2\\ &amp;=\frac{1}{(\omega-\omega_0)^2+(\Gamma_i/2)^2}. \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mi>I</mi><mo stretchy="false">(</mo><mi>ω</mi><mo stretchy="false">)</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>∝</mo><msup><mrow><mo fence="true">∣</mo><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>t</mi><mi mathvariant="normal">/</mi><mn>2</mn></mrow></msup><msup><mi>e</mi><mrow><mi>i</mi><mo stretchy="false">(</mo><mi>ω</mi><mo>−</mo><msub><mi>ω</mi><mn>0</mn></msub><mo stretchy="false">)</mo><mi>t</mi></mrow></msup><mtext> </mtext><mi>d</mi><mi>t</mi><mo fence="true">∣</mo></mrow><mn>2</mn></msup></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mfrac><mn>1</mn><mrow><mo stretchy="false">(</mo><mi>ω</mi><mo>−</mo><msub><mi>ω</mi><mn>0</mn></msub><msup><mo stretchy="false">)</mo><mn>2</mn></msup><mo>+</mo><mo stretchy="false">(</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi mathvariant="normal">/</mi><mn>2</mn><msup><mo stretchy="false">)</mo><mn>2</mn></msup></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>在 ω = ω<sub>0</sub> 处，分母为 (Γ<sub>i</sub>/2)²。强度降到一半时，分母翻倍，所以 |ω − ω<sub>0</sub>| = Γ<sub>i</sub>/2。双通道算例给出 Δν ≈ 477.5 kHz。</p>
</details>
</section>
<section class="wiki-module" id="wikiRate">
<h3>自发辐射与 Einstein A 系数</h3>
<h4>一、真空里为什么能发出光子</h4>
<p>上一节把 <i>A</i><sub>if</sub> 当作已知量。这里从激发原子与电磁场的相互作用出发，求出从 <i>i</i> 到 <i>f</i> 的单通道速率。设原子与自由空间电磁场弱耦合，起初场处于真空，且 <i>E</i><sub>i</sub> &gt; <i>E</i><sub>f</sub>。忽略反冲，光子带走能量 ℏω<sub>if</sub> = <i>E</i><sub>i</sub> − <i>E</i><sub>f</sub>。</p>
<p>把场的每个模式看作一个量子谐振子。<i>a</i><sup>†</sup> 把模式里的光子数增加一个，作用在真空上得到单光子态。一般地，产生光子的振幅因子是 √(<i>n</i>+1)，模平方是 <i>n</i>+1。<i>n</i> = 0 时还剩 1，这就是自发发射项。</p>
<div class="eq long"><math display="block" title="\langle n+1|a^\dagger|n\rangle=\sqrt{n+1},\qquad \langle 1|a^\dagger|0\rangle=1."><mrow><mo stretchy="false">⟨</mo><mi>n</mi><mo>+</mo><mn>1</mn><mi mathvariant="normal">∣</mi><msup><mi>a</mi><mo>†</mo></msup><mi mathvariant="normal">∣</mi><mi>n</mi><mo stretchy="false">⟩</mo><mo>=</mo><msqrt><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></msqrt><mo separator="true">,</mo><mspace width="2em"/><mo stretchy="false">⟨</mo><mn>1</mn><mi mathvariant="normal">∣</mi><msup><mi>a</mi><mo>†</mo></msup><mi mathvariant="normal">∣</mi><mn>0</mn><mo stretchy="false">⟩</mo><mo>=</mo><mn>1.</mn></mrow></math></div>

<figure class="wiki-figure">
<svg viewBox="0 0 420 142" role="img" aria-label="原子由能量较高的初态 i 向下跃迁至末态 f，并发出能量为两态之差的光子">
  <defs><marker id="wikiEmissionHead" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--apple-blue)"/></marker></defs>
  <path d="M28 26h132M28 111h132" stroke="var(--apple-label)" stroke-width="2"/>
  <text x="28" y="19">初态 i</text><text x="28" y="134">末态 f</text>
  <path d="M115 32v72M126 68h38" stroke="var(--apple-blue)" stroke-width="2" marker-end="url(#wikiEmissionHead)" fill="none"/>
  <path d="M174 68q8-16 16 0t16 0t16 0t16 0t16 0" stroke="var(--apple-blue)" stroke-width="2" fill="none"/>
  <text class="g" x="268" y="74">ℏω = Eᵢ − E<tspan baseline-shift="sub" font-size="12">f</tspan></text>
</svg>
<figcaption><b>图 3.</b> 原子跃迁到较低能态，场从真空变为单光子态。能级间距仅作示意。</figcaption>
</figure>

<h4>二、先算一个光子模式的跃迁振幅</h4>
<p>光波长远大于原子的空间尺度时，可以用原子中心处的电场代替原子各处的电场。电偶极相互作用为 <i>H</i>′ = −<b>d</b>·<b>E</b>。记 <b>d</b><sub>fi</sub> = ⟨<i>f</i>|<b>d</b>|<i>i</i>⟩。对体积 <i>V</i> 中的一个平面波模式，用波矢 <b>k</b> 和横向偏振 λ 标记。真空到单光子态的电场矩阵元含因子 √[ℏω<sub>k</sub>/(2ε₀<i>V</i>)]。</p>
<div class="eq long"><math display="block" title="\begin{aligned} \mathcal M_{\mathbf k\lambda}&amp;=\langle f;1_{\mathbf k\lambda}|H'|i;0\rangle,\\ |\mathcal M_{\mathbf k\lambda}|^2&amp;=\frac{\hbar\omega_k}{2\varepsilon_0 V} \left|\boldsymbol\epsilon_{\mathbf k\lambda}^{*}\cdot\mathbf d_{fi}\right|^2. \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mi mathvariant="script">M</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mo stretchy="false">⟨</mo><mi>f</mi><mo separator="true">;</mo><msub><mn>1</mn><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub><mi mathvariant="normal">∣</mi><msup><mi>H</mi><mo mathvariant="normal" lspace="0em" rspace="0em">′</mo></msup><mi mathvariant="normal">∣</mi><mi>i</mi><mo separator="true">;</mo><mn>0</mn><mo stretchy="false">⟩</mo><mo separator="true">,</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mi mathvariant="normal">∣</mi><msub><mi mathvariant="script">M</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mfrac><mrow><mi mathvariant="normal">ℏ</mi><msub><mi>ω</mi><mi>k</mi></msub></mrow><mrow><mn>2</mn><msub><mi>ε</mi><mn>0</mn></msub><mi>V</mi></mrow></mfrac><msup><mrow><mo fence="true">∣</mo><msubsup><mi mathvariant="bold-italic">ϵ</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow><mo lspace="0em" rspace="0em">∗</mo></msubsup><mo>⋅</mo><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><mo fence="true">∣</mo></mrow><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>点积挑出偶极矩阵元沿该偏振方向的分量。同一个偶极向不同方向发光时，耦合强度因此不同。</p>

<h4>三、费米黄金律怎样把振幅变成速率</h4>
<p>一阶微扰振幅来自各时刻的相干累加。若初末能量差与光子能量匹配，各时刻的相位就一致。失谐时，相位随时间转动，贡献部分抵消。自由空间的模式足够密集时，费米黄金律将这种共振选频写成能量 δ 函数。对不同光子模式的速率求和，得到通往指定原子末态的 <i>A</i><sub>if</sub>。</p>
<div class="eq long"><math display="block" title="\begin{aligned} A_{if}=\frac{2\pi}{\hbar}\sum_{\mathbf k,\lambda} &amp;|\mathcal M_{\mathbf k\lambda}|^2\\[-2pt] &amp;\times\delta(E_i-E_f-\hbar\omega_k). \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><mfrac><mrow><mn>2</mn><mi>π</mi></mrow><mi mathvariant="normal">ℏ</mi></mfrac><munder><mo>∑</mo><mrow><mi mathvariant="bold">k</mi><mo separator="true">,</mo><mi>λ</mi></mrow></munder></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mi mathvariant="normal">∣</mi><msub><mi mathvariant="script">M</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>×</mo><mi>δ</mi><mo stretchy="false">(</mo><msub><mi>E</mi><mi>i</mi></msub><mo>−</mo><msub><mi>E</mi><mi>f</mi></msub><mo>−</mo><mi mathvariant="normal">ℏ</mi><msub><mi>ω</mi><mi>k</mi></msub><mo stretchy="false">)</mo><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<details><summary>从有限时间的跃迁概率到黄金律</summary>
<p>设观察时间为 <i>T</i>，Δ = ω<sub>k</sub> − ω<sub>if</sub>。一阶微扰的时间积分是 ∫<sub>0</sub><sup>T</sup> e<sup>iΔt</sup> d<i>t</i>。取模平方并除以 <i>T</i>，得到下面的选频函数。</p>
<div class="eq long"><math display="block" title="\frac{1}{T}\left|\int_0^T e^{i\Delta t}dt\right|^2 =\frac{4\sin^2(\Delta T/2)}{T\Delta^2}."><mrow><mfrac><mn>1</mn><mi>T</mi></mfrac><msup><mrow><mo fence="true">∣</mo><msubsup><mo>∫</mo><mn>0</mn><mi>T</mi></msubsup><msup><mi>e</mi><mrow><mi>i</mi><mi mathvariant="normal">Δ</mi><mi>t</mi></mrow></msup><mi>d</mi><mi>t</mi><mo fence="true">∣</mo></mrow><mn>2</mn></msup><mo>=</mo><mfrac><mrow><mn>4</mn><msup><mrow><mi>sin</mi><mo>⁡</mo></mrow><mn>2</mn></msup><mo stretchy="false">(</mo><mi mathvariant="normal">Δ</mi><mi>T</mi><mi mathvariant="normal">/</mi><mn>2</mn><mo stretchy="false">)</mo></mrow><mrow><mi>T</mi><msup><mi mathvariant="normal">Δ</mi><mn>2</mn></msup></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<p>随着 <i>T</i> 增大，峰宽收窄而总面积保持 2π。对连续模式积分时，它趋于 2πδ(Δ)。再乘 |ℳ|²/ℏ²，并用 δ(Δ) = ℏδ(<i>E</i><sub>i</sub> − <i>E</i><sub>f</sub> − ℏω<sub>k</sub>)，就得到上式。弱耦合下，这一步使用比场相关时间长、比显著布居衰减所需时间短的时间尺度。</p>
</details>

<h4>四、把离散模式加总为连续积分</h4>
<p>在边长 <i>L</i> 的周期盒中，每个波矢分量相隔 2π/<i>L</i>。一个波矢点在三维 <b>k</b> 空间占 (2π)³/<i>V</i>。用球坐标积分后，薄球壳的体积给出 <i>k</i>² d<i>k</i> dΩ。由 ω<sub>k</sub> = <i>ck</i>，得到下式。偏振仍单独求和。</p>
<div class="eq long"><math display="block" title="\sum_{\mathbf k}\longrightarrow \frac{V}{(2\pi)^3}\int\frac{\omega^2}{c^3}\,d\omega\,d\Omega ."><mrow><munder><mo>∑</mo><mi mathvariant="bold">k</mi></munder><mo>⟶</mo><mfrac><mi>V</mi><mrow><mo stretchy="false">(</mo><mn>2</mn><mi>π</mi><msup><mo stretchy="false">)</mo><mn>3</mn></msup></mrow></mfrac><mo>∫</mo><mfrac><msup><mi>ω</mi><mn>2</mn></msup><msup><mi>c</mi><mn>3</mn></msup></mfrac><mtext> </mtext><mi>d</mi><mi>ω</mi><mtext> </mtext><mi>d</mi><mi mathvariant="normal">Ω</mi><mi mathvariant="normal">.</mi></mrow></math></div>
<p>固定发射方向 <b>k̂</b> 时，两个横向偏振构成垂直于 <b>k̂</b> 的平面。把两个偏振的投影模平方相加，得到偶极在该平面内的模平方。</p>
<div class="eq long"><math display="block" title="\sum_\lambda|\boldsymbol\epsilon_{\mathbf k\lambda}^* \cdot\mathbf d_{fi}|^2 =|\mathbf d_{fi}|^2-|\hat{\mathbf k}\cdot\mathbf d_{fi}|^2."><mrow><munder><mo>∑</mo><mi>λ</mi></munder><mi mathvariant="normal">∣</mi><msubsup><mi mathvariant="bold-italic">ϵ</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow><mo>∗</mo></msubsup><mo>⋅</mo><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mo>=</mo><mi mathvariant="normal">∣</mi><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mo>−</mo><mi mathvariant="normal">∣</mi><mover accent="true"><mi mathvariant="bold">k</mi><mo>^</mo></mover><mo>⋅</mo><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></math></div>
<p>对所有方向积分。球面对称性使 k̂<sub>x</sub>²、k̂<sub>y</sub>²、k̂<sub>z</sub>² 的平均值相同，三者之和为 1，交叉项的平均值为零。因此方向投影的模平方平均占 |<b>d</b><sub>fi</sub>|² 的 1/3，横向部分占 2/3。再乘全立体角 4π，就得到 8π/3。以沿 <i>z</i> 的线性偶极为例，横向投影模平方正比于 sin²θ，沿偶极轴为零，垂直于偶极轴时最大。</p>
<div class="eq long"><math display="block" title="\int d\Omega\sum_\lambda |\boldsymbol\epsilon_{\mathbf k\lambda}^*\cdot\mathbf d_{fi}|^2 =\frac{8\pi}{3}|\mathbf d_{fi}|^2."><mrow><mo>∫</mo><mi>d</mi><mi mathvariant="normal">Ω</mi><munder><mo>∑</mo><mi>λ</mi></munder><mi mathvariant="normal">∣</mi><msubsup><mi mathvariant="bold-italic">ϵ</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow><mo>∗</mo></msubsup><mo>⋅</mo><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mo>=</mo><mfrac><mrow><mn>8</mn><mi>π</mi></mrow><mn>3</mn></mfrac><mi mathvariant="normal">∣</mi><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></math></div>

<h4>五、合并系数，得到自由空间的 Einstein A</h4>
<p>单光子电场的模平方贡献一个 ω。三维模式密度贡献 ω²。能量 δ 函数把频率固定为 ω<sub>if</sub>，并带来 1/ℏ。把这些因子代回黄金律。</p>
<div class="eq long"><math display="block" title="\begin{aligned} A_{if} &amp;=\frac{2\pi}{\hbar}\frac{\hbar\omega_{if}}{2\varepsilon_0 V} \frac{V\omega_{if}^{2}}{(2\pi)^3c^3}\\ &amp;\quad\times\frac{8\pi}{3}|\mathbf d_{fi}|^2\frac{1}{\hbar} =\frac{\omega_{if}^3|\mathbf d_{fi}|^2}{3\pi\varepsilon_0\hbar c^3}. \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mfrac><mrow><mn>2</mn><mi>π</mi></mrow><mi mathvariant="normal">ℏ</mi></mfrac><mfrac><mrow><mi mathvariant="normal">ℏ</mi><msub><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub></mrow><mrow><mn>2</mn><msub><mi>ε</mi><mn>0</mn></msub><mi>V</mi></mrow></mfrac><mfrac><mrow><mi>V</mi><msubsup><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow><mn>2</mn></msubsup></mrow><mrow><mo stretchy="false">(</mo><mn>2</mn><mi>π</mi><msup><mo stretchy="false">)</mo><mn>3</mn></msup><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mspace width="1em"/><mo>×</mo><mfrac><mrow><mn>8</mn><mi>π</mi></mrow><mn>3</mn></mfrac><mi mathvariant="normal">∣</mi><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mfrac><mn>1</mn><mi mathvariant="normal">ℏ</mi></mfrac><mo>=</mo><mfrac><mrow><msubsup><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow><mn>3</mn></msubsup><mi mathvariant="normal">∣</mi><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow><mrow><mn>3</mn><mi>π</mi><msub><mi>ε</mi><mn>0</mn></msub><mi mathvariant="normal">ℏ</mi><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>量子化体积 <i>V</i> 抵消。用三个球分量 <i>d</i><sub>q</sub> 表示偶极矢量的模平方，即得式 (4)。</p>
<div class="eq wiki-numbered" id="wikiEq4"><math display="block" title="A_{if}=\frac{\omega_{if}^3}{3\pi\varepsilon_0\hbar c^3}\sum_{q=-1}^1|\langle f|d_q|i\rangle|^2."><mrow><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><mfrac><msubsup><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow><mn>3</mn></msubsup><mrow><mn>3</mn><mi>π</mi><msub><mi>ε</mi><mn>0</mn></msub><mi mathvariant="normal">ℏ</mi><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac><munderover><mo>∑</mo><mrow><mi>q</mi><mo>=</mo><mo>−</mo><mn>1</mn></mrow><mn>1</mn></munderover><mi mathvariant="normal">∣</mi><mo stretchy="false">⟨</mo><mi>f</mi><mi mathvariant="normal">∣</mi><msub><mi>d</mi><mi>q</mi></msub><mi mathvariant="normal">∣</mi><mi>i</mi><mo stretchy="false">⟩</mo><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq4" aria-label="公式 4">(4)</a></div>
<p>式 (4) 适用于自由空间真空中的电偶极发射，初态和末态均指定到磁子态。对每个原子末态应用该式时，光子方向和偏振已经求和。角频率用 rad/s，磁子态间的偶极矩阵元用 C·m，计算结果用 s⁻¹。频率翻倍、矩阵元保持相同时，速率变为八倍。<sup><a href="#wikiRef2">[2]</a></sup></p>

<h4>六、¹⁷¹Yb 算例 · ³D₁ → ³P₀（1389 nm）</h4>
<p>图 1 的三条箭头各有自己的 Einstein <i>A</i>。先算 ³D₁ → ³P₀ 这一支。数据库给出真空波长约 <span id="wikiRateWavelength"></span> nm、电子 <i>J</i> 约化偶极矩阵元约 <span id="wikiRateDipole"></span> <i>ea</i><sub>0</sub>。用 ω = 2π<i>c</i>/λ 换算，并将矩阵元乘 <i>ea</i><sub>0</sub> ≈ 8.48 × 10⁻³⁰ C·m。<sup><a href="#wikiRef1">[1]</a></sup></p>
<p>这里使用的是约化矩阵元。按后文<a href="#wikiEq6">式 (6)</a> 的角动量约定，对末态磁子态和球分量求和，电子 <i>J</i> 模型中出现 1/(2<i>J</i><sub>i</sub>+1)。³D₁ 的 <i>J</i><sub>i</sub> = 1，所以除以 3。代入<a href="#wikiEq7">式 (7)</a>，本支速率 <i>A</i><sub>³P₀</sub> ≈ <strong id="wikiRatePartial"></strong>。</p>
<p>用前一节的总寿命换算 Γ<sub>i</sub> = 1/τ<sub>i</sub>，得到 <strong id="wikiRateTotal"></strong>。两者相除得到约 <strong id="wikiRateBranch"></strong>。用独立的三个分通道速率求寿命时，应先把它们加起来再取倒数。本例的约化矩阵元来自含寿命与理论分支的文献汇编，因此这一步核对的是公式和单位。<a href="#wikiD1Example">回看三条理论分支</a></p>
</section>
<section class="wiki-module" id="wikiDipole">
<h3>电偶极矩阵元</h3>
<p>在单电子中心场中，ψ<sub>nℓm</sub> = <i>R</i><sub>nℓ</sub>(<i>r</i>)<i>Y</i><sub>ℓm</sub>，电偶极算符的球分量为 −<i>erC</i><sup>(1)</sup><sub>q</sub>。矩阵元分解为径向和角向积分。</p>
<div class="eq wiki-numbered" id="wikiEq5"><math display="block" title="\langle f|d_q|i\rangle=-e\int_0^\infty R_f^*rR_i\,r^2dr\;\langle Y_f|C_q^{(1)}|Y_i\rangle."><mrow><mo stretchy="false">⟨</mo><mi>f</mi><mi mathvariant="normal">∣</mi><msub><mi>d</mi><mi>q</mi></msub><mi mathvariant="normal">∣</mi><mi>i</mi><mo stretchy="false">⟩</mo><mo>=</mo><mo>−</mo><mi>e</mi><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><msubsup><mi>R</mi><mi>f</mi><mo>∗</mo></msubsup><mi>r</mi><msub><mi>R</mi><mi>i</mi></msub><mtext> </mtext><msup><mi>r</mi><mn>2</mn></msup><mi>d</mi><mi>r</mi><mtext>  </mtext><mo stretchy="false">⟨</mo><msub><mi>Y</mi><mi>f</mi></msub><mi mathvariant="normal">∣</mi><msubsup><mi>C</mi><mi>q</mi><mrow><mo stretchy="false">(</mo><mn>1</mn><mo stretchy="false">)</mo></mrow></msubsup><mi mathvariant="normal">∣</mi><msub><mi>Y</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq5" aria-label="公式 5">(5)</a></div>
<p>径向积分决定波函数重叠。角积分要求宇称改变，单电子有 Δℓ = ±1，原子总角动量满足 Δ<i>J</i>、Δ<i>F</i> = 0, ±1，排除 0 ↔ 0。球分量 <i>q</i> = <i>m</i><sub>f</sub> − <i>m</i><sub>i</sub>。</p>
<p>电子轨道角动量和自旋耦合成 <i>J</i>，再与核自旋 <i>I</i> 耦合为 <i>F</i>。Wigner–Eckart 定理将磁子态权重写成 3-j 符号。</p>
<div class="eq wiki-numbered" id="wikiEq6"><math display="block" title="\begin{aligned}\langle F_fm_f|d_q|F_im_i\rangle &amp;=(-1)^{F_f-m_f}\\[-3pt] &amp;\quad \times\begin{pmatrix}F_f&amp;1&amp;F_i\\-m_f&amp;q&amp;m_i\end{pmatrix} \langle F_f\Vert d\Vert F_i\rangle.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mo stretchy="false">⟨</mo><msub><mi>F</mi><mi>f</mi></msub><msub><mi>m</mi><mi>f</mi></msub><mi mathvariant="normal">∣</mi><msub><mi>d</mi><mi>q</mi></msub><mi mathvariant="normal">∣</mi><msub><mi>F</mi><mi>i</mi></msub><msub><mi>m</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mo stretchy="false">(</mo><mo>−</mo><mn>1</mn><msup><mo stretchy="false">)</mo><mrow><msub><mi>F</mi><mi>f</mi></msub><mo>−</mo><msub><mi>m</mi><mi>f</mi></msub></mrow></msup></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mspace width="1em"/><mo>×</mo><mrow><mo fence="true">(</mo><mtable rowspacing="0.16em" columnalign="center center center" columnspacing="1em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mn>1</mn></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>i</mi></msub></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><mrow><mo>−</mo><msub><mi>m</mi><mi>f</mi></msub></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>q</mi></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>m</mi><mi>i</mi></msub></mstyle></mtd></mtr></mtable><mo fence="true">)</mo></mrow><mo stretchy="false">⟨</mo><msub><mi>F</mi><mi>f</mi></msub><mi mathvariant="normal">∥</mi><mi>d</mi><mi mathvariant="normal">∥</mi><msub><mi>F</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math><a class="wiki-eqno" href="#wikiEq6" aria-label="公式 6">(6)</a></div>
<details><summary>由电子约化矩阵元到超精细分量</summary>
<p>当核自旋是旁观者时，6-j 符号连接电子和超精细约化矩阵元。</p>
<div class="eq"><math display="block" title="\begin{aligned}|\langle F_f\Vert d\Vert F_i\rangle|^2 &amp;=(2F_f+1)(2F_i+1)\\ &amp;\quad\times\begin{Bmatrix}J_f&amp;F_f&amp;I\\F_i&amp;J_i&amp;1\end{Bmatrix}^{2} |\langle J_f\Vert d\Vert J_i\rangle|^2.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mi mathvariant="normal">∣</mi><mo stretchy="false">⟨</mo><msub><mi>F</mi><mi>f</mi></msub><mi mathvariant="normal">∥</mi><mi>d</mi><mi mathvariant="normal">∥</mi><msub><mi>F</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mo stretchy="false">(</mo><mn>2</mn><msub><mi>F</mi><mi>f</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo><mo stretchy="false">(</mo><mn>2</mn><msub><mi>F</mi><mi>i</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mspace width="1em"/><mo>×</mo><msup><mrow><mo fence="true">{</mo><mtable rowspacing="0.16em" columnalign="center center center" columnspacing="1em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>J</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>I</mi></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>J</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mn>1</mn></mstyle></mtd></mtr></mtable><mo fence="true">}</mo></mrow><mn>2</mn></msup><mi mathvariant="normal">∣</mi><mo stretchy="false">⟨</mo><msub><mi>J</mi><mi>f</mi></msub><mi mathvariant="normal">∥</mi><mi>d</mi><mi mathvariant="normal">∥</mi><msub><mi>J</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>固定 <i>m</i><sub>i</sub> 和 <i>F</i><sub>f</sub>，对所有 <i>m</i><sub>f</sub> 与 <i>q</i> 求和时，3-j 平方之和为 1/(2<i>F</i><sub>i</sub>+1)。若各分量的频率差不可忽略，应逐条计算速率。</p>
<p>Yb 的两个价电子可用反对称化的 LS 或 jj 耦合组态展开。到同一末态的组态振幅按相位相加，再取模平方。不同正交末态的速率直接相加。绝对约化矩阵元需要原子结构计算或独立测量。<sup><a href="#wikiRef2">[2]</a></sup></p>
</details>
</section>
<section class="wiki-module" id="wikiYb">
<h3>低激发态</h3>
<h4>³D₁ → ³P₀、³P₁、³P₂</h4>
<p>取弱场电子 <i>J</i> 模型，忽略超精细分量间的频差。令 <i>D</i><sub>J</sub> 为 ³D₁ 到 ³P<sub>J</sub> 的电子约化偶极矩阵元。对末态磁子态求和，得到</p>
<div class="eq wiki-numbered" id="wikiEq7"><math display="block" title="A_J=\frac{\omega_J^3}{3\pi\varepsilon_0\hbar c^3}\frac{|D_J|^2}{2J_i+1},\qquad J_i=1."><mrow><msub><mi>A</mi><mi>J</mi></msub><mo>=</mo><mfrac><msubsup><mi>ω</mi><mi>J</mi><mn>3</mn></msubsup><mrow><mn>3</mn><mi>π</mi><msub><mi>ε</mi><mn>0</mn></msub><mi mathvariant="normal">ℏ</mi><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac><mfrac><mrow><mi mathvariant="normal">∣</mi><msub><mi>D</mi><mi>J</mi></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow><mrow><mn>2</mn><msub><mi>J</mi><mi>i</mi></msub><mo>+</mo><mn>1</mn></mrow></mfrac><mo separator="true">,</mo><mspace width="2em"/><msub><mi>J</mi><mi>i</mi></msub><mo>=</mo><mn>1.</mn></mrow></math><a class="wiki-eqno" href="#wikiEq7" aria-label="公式 7">(7)</a></div>
<p>只计这三支时，寿命为 1/∑<sub>J</sub><i>A</i><sub>J</sub>，分支比为 <i>A</i><sub>J</sub>/∑<sub>K</sub><i>A</i><sub>K</sub>，因此由各支的 ω<sup>3</sup>|<i>D</i>|² 相对大小决定。要细分到 <i>F,m</i><sub>F</sub>，可用式 <a href="#wikiEq6">(6)</a> 逐条计算。站内数据页列出三支的理论值及其来源。<sup><a href="#wikiRef1">[1]</a> <a href="#wikiRef2">[2]</a></sup></p>
<p>三条理论分支列在本章开头的图 1 下方。<a href="#wikiD1Example">回看能级图与分支表</a></p>
<h4>³P₁ → ¹S₀（556 nm）</h4>
<p>取弱场下 <i>F</i> = 3/2、<i>m</i><sub>F</sub> = +1/2。从伸展态施加一次 <i>F</i><sub>−</sub> = <i>J</i><sub>−</sub> + <i>I</i><sub>−</sub>，用 |<i>m</i><sub>J</sub>,<i>m</i><sub>I</sub>⟩ 基底表示初态。</p>
<div class="eq"><math display="block" title="|i\rangle=\sqrt{2/3}\,|0,+1/2\rangle+\sqrt{1/3}\,|1,-1/2\rangle."><mrow><mi mathvariant="normal">∣</mi><mi>i</mi><mo stretchy="false">⟩</mo><mo>=</mo><msqrt><mrow><mn>2</mn><mi mathvariant="normal">/</mi><mn>3</mn></mrow></msqrt><mtext> </mtext><mi mathvariant="normal">∣</mi><mn>0</mn><mo separator="true">,</mo><mo>+</mo><mn>1</mn><mi mathvariant="normal">/</mi><mn>2</mn><mo stretchy="false">⟩</mo><mo>+</mo><msqrt><mrow><mn>1</mn><mi mathvariant="normal">/</mi><mn>3</mn></mrow></msqrt><mtext> </mtext><mi mathvariant="normal">∣</mi><mn>1</mn><mo separator="true">,</mo><mo>−</mo><mn>1</mn><mi mathvariant="normal">/</mi><mn>2</mn><mo stretchy="false">⟩</mo><mi mathvariant="normal">.</mi></mrow></math></div>
<p>E1 算符保持 <i>m</i><sub>I</sub>。到 <i>J</i><sub>f</sub> = 0 时，两项的电子跃迁强度相同，平方权重给出线内的核自旋分支比。自旋轨道混合使 ³P₁ 获得单重态成分，从而产生互组合跃迁。</p>
<figure class="wiki-figure ">
<svg viewBox="0 0 415 232" role="img" aria-label="556 纳米自发辐射后核自旋为正二分之一的概率为三分之二，负二分之一为三分之一。">
<text text-anchor="middle" x="208" y="23">³P₁　F = 3/2，m<tspan baseline-shift="sub" font-size="12">F</tspan> = +1/2</text>
<path d="M93 40H322M20 166H170M245 166H395" stroke="var(--apple-label)" stroke-width="3"/>
<path d="M195 51L103 152" stroke="var(--apple-blue)" stroke-width="4"/><path d="M221 51L312 152" stroke="var(--apple-orange)" stroke-width="2"/>
<path d="M94 162l6-19 12 10Z" fill="var(--apple-blue)"/><path d="M321 162l-5-18-12 10Z" fill="var(--apple-orange)"/>
<g text-anchor="middle"><text x="208" y="116" class="quiet">556 nm</text><text x="90" y="100" class="label g">2/3</text><text class="label o" x="325" y="100">1/3</text>
<text x="95" y="194">m<tspan baseline-shift="sub" font-size="12">I</tspan> = +1/2</text><text x="320" y="194">m<tspan baseline-shift="sub" font-size="12">I</tspan> = −1/2</text><text x="208" y="218">¹S₀</text></g></svg>
<figcaption><b>图 4.</b> 给定发出 556 nm 光子时的核自旋分支。忽略塞曼频差并对所有发射方向求和。</figcaption>
</figure>
<details><summary>强允许跃迁和亚稳态</summary>
<p>¹P₁ → ¹S₀ 是强允许跃迁。计算 ¹P₁ 总寿命时还需加上弱泄漏通道。¹⁷¹Yb 的 ³P₀ 可经超精细相互作用混入 <i>J</i> = 1 成分，从而发生 ³P₀ → ¹S₀ 辐射。<sup><a href="#wikiRef1">[1]</a></sup></p>
</details>
</section>
<section class="wiki-module" id="wikiRydberg">
<h3>里德堡态的自发辐射</h3>
<p>在单通道近似下，有效主量子数 ν = <i>n</i> − δ，束缚能按 ν<sup>−2</sup> 标度。相邻里德堡态的典型能级间隔按 ν<sup>−3</sup> 缩小，偶极矩阵元的尺度可按 ν² 增长。代入式 <a href="#wikiEq4">(4)</a>，单条相邻跃迁的速率仍可按 ν<sup>−5</sup> 下降。</p>
<p>总寿命要纳入所有能量更低的末态。低角动量态到低能级的跃迁频率较大，常显著影响总率，辐射寿命常见约 ν³ 的尺度。近圆态以相邻跃迁为主，可呈 ν⁵ 的尺度。具体分支须按态计算。</p>
<p>对 ¹⁷¹Yb 6s65s，要指明超精细分支、磁子态和所用离子阈值。多通道量子亏损理论（MQDT）用通道混合表示本征态，跃迁幅值取决于各通道的权重和相位。<sup><a href="#wikiRef3">[3]</a></sup></p>
</section>
<section class="wiki-module" id="wikiThermal">
<h3>黑体辐射与有限温度寿命</h3>
<p>温度 <i>T</i> 的黑体场使每个角频率 ω 的模式具有平均光子数 n̄ = [exp(ℏω/<i>k</i><sub>B</sub><i>T</i>) − 1]<sup>−1</sup>。向下的跃迁率含自发和受激发射，向上则有吸收。</p>
<div class="eq wiki-numbered" id="wikiEq8"><math display="block" title="\tau_{\rm out}^{-1}=\sum_{E_f&lt;E_i} A_{if}(1+\bar n_{if})+\sum_{E_f>E_i} A_{fi}\bar n_{if}."><mrow><msubsup><mi>τ</mi><mrow><mi mathvariant="normal">o</mi><mi mathvariant="normal">u</mi><mi mathvariant="normal">t</mi></mrow><mrow><mo>−</mo><mn>1</mn></mrow></msubsup><mo>=</mo><munder><mo>∑</mo><mrow><msub><mi>E</mi><mi>f</mi></msub><mo>&lt;</mo><msub><mi>E</mi><mi>i</mi></msub></mrow></munder><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo stretchy="false">(</mo><mn>1</mn><mo>+</mo><msub><mover accent="true"><mi>n</mi><mo>ˉ</mo></mover><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo stretchy="false">)</mo><mo>+</mo><munder><mo>∑</mo><mrow><msub><mi>E</mi><mi>f</mi></msub><mo>&gt;</mo><msub><mi>E</mi><mi>i</mi></msub></mrow></munder><msub><mi>A</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msub><mover accent="true"><mi>n</mi><mo>ˉ</mo></mover><mrow><mi>i</mi><mi>f</mi></mrow></msub><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq8" aria-label="公式 8">(8)</a></div>
<p>式 (8) 按束缚磁子态求和，<i>A</i><sub>fi</sub> 是反向自发辐射率。每个 n̄<sub>if</sub> 使用本通道的频率。零温时只剩向下自发发射。有限温度下，首次跃迁概率仍由各分通道率除以总离开率。若有电离，离开率还应计入连续谱通道。</p>
<figure class="wiki-figure ">
<svg viewBox="0 0 415 238" role="img" aria-label="里德堡初态既能向下发射也能吸收热光子进入更高的能级。">
<path d="M26 28H219M26 13H219M26 207H219" stroke="var(--apple-label-2)" stroke-width="2"/><path d="M26 100H219" stroke="var(--apple-label)" stroke-width="3.5"/>
<text x="235" y="106" font-weight="600">里德堡初态 i</text>
<path d="M105 93V43" stroke="var(--apple-orange)" stroke-width="3"/><path d="M105 31l-7 15h14Z" fill="var(--apple-orange)"/>
<path d="M105 107V192" stroke="var(--apple-blue)" stroke-width="3"/><path d="M105 204l-7-15h14Z" fill="var(--apple-blue)"/>
<text x="130" y="69" class="o">吸收热光子</text><text x="130" y="161" class="g">自发发射 + 受激发射</text>
<text class="quiet" x="235" y="30">高能态</text><text class="quiet" x="235" y="213">低能态</text>
</svg>
<figcaption><b>图 5.</b> 里德堡初态可通过发射向下跃迁，也可吸收热光子向上跃迁。</figcaption>
</figure>
</section>
</section>
<section class="wiki-chapter" id="wikiCompute">
<h2>RydCalc 实现</h2>
<section class="wiki-module" id="wikiCodeStates">
<h3>态与能量</h3>
<p><code>Ytterbium171.get_state</code> 按有效主量子数、轨道量子数、<i>F</i> 和 <i>m</i><sub>F</sub> 选择 MQDT 本征态。对象保存以 Hz 表示的 <i>E</i>/<i>h</i>、离子阈值对应的有效量子数，以及通道系数。若需矩阵元，须保留通道贡献。近基态另有 <code>get_state_nist</code> 入口，按 <i>n,S,L,J,F,m</i><sub>F</sub> 查数据并构造态。<a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/alkaline_hyperfine.py#L762-L907">构造函数源码</a></p>
</section>
<section class="wiki-module" id="wikiCodeRates">
<h3>矩阵元和单通道速率</h3>
<table class="wiki-table">
<thead><tr><th>公式中的量</th><th>RydCalc 实现</th></tr></thead>
<tbody>
<tr><td>偶极矩阵元</td><td><code>get_multipole_me(k=1)</code> 对通道对相干求和，用 3-j、6-j 及径向积分得到以 <i>ea</i><sub>0</sub> 为单位的矩阵元。</td></tr>
<tr><td>角频率与热因子</td><td><code>partial_decay()</code> 将能量差乘 2π，取正号时乘 1+n̄，取负号时乘 n̄。速率用 |ω|³。</td></tr>
<tr><td>环境和单位</td><td><code>env.ldos(|ω|/(2π), q)</code> 修正态密度。单位换算因子含 (<i>ea</i><sub>0</sub>)²，返回 s⁻¹。</td></tr>
</tbody></table>
<p>矩阵元代码只对外层电子作用，并跳过带 <code>no_me</code> 的通道。由此应单独核查低激发态的绝对跃迁强度，尤其是依赖态混合的弱通道。<a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/hydrogen.py#L506-L590">矩阵元源码</a> · <a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/hydrogen.py#L632-L680">单通道源码</a></p>
</section>
<section class="wiki-module" id="wikiCodeTotal">
<h3>末态枚举与总率</h3>
<p><code>total_decay()</code> 调用 <code>single_basis.fill()</code>，后者由 <code>get_nearby()</code> 枚举候选态。该版本用 <code>dn=st.n</code>、<code>dl=1</code>、<code>dm=1</code> 设定枚举窗口，并以 <code>s.n &lt; st.n+10</code> 截断候选态。总率的倒数给出所枚举通道范围内的寿命。</p>
<pre><code>rows = atom.total_decay(
    st, env, printstates=True)
G = sum(rate for _, rate in rows)
if G &gt; 0:
    tau = 1 / G  <span># 秒</span>
    beta = [(f, r/G)
            for f, r in rows]</code></pre>
<p>检查两个结果是否随末态窗口扩展而稳定，另行核对重要低能态是否进入通道表。该版本的 <code>total_decay</code> 形参 <code>include_fn</code> 未传入内部枚举。<a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/hydrogen.py#L682-L732">总率源码</a> · <a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/alkaline_hyperfine.py#L1078-L1153">末态枚举源码</a></p>
</section>
</section>
<section class="wiki-chapter" id="wikiExperiment">
<h2>实验测量</h2>
<section class="wiki-module" id="wikiMeasureLifetime">
<h3>寿命测量</h3>
<p>低激发态可用短脉冲制备后记录时间分辨荧光，拟合指数衰减。以自然线宽反推寿命时，需分辨功率展宽、多普勒展宽和激光线宽等贡献。</p>
<p>里德堡态可通过激发、等待、反激发后的回收布居测量，也可用场电离读出。Muniz 等在 Fig. 7(a) 扫描两次 π 脉冲的间隔，测量反激发后的返回布居。<sup><a href="#wikiRef4">[4]</a></sup></p>
<figure class="wiki-figure wiki-pulse">
<svg viewBox="0 0 440 95" role="img" aria-label="激发后等待可变时间 t，再读出初态布居。">
<path d="M12 74H428" stroke="var(--apple-label-2)" stroke-width="1.5"/>
<path d="M38 74V38H90V74" fill="var(--apple-blue-tint)" stroke="var(--apple-blue)" stroke-width="2"/><path d="M333 74V38H400V74" fill="var(--apple-surface-2)" stroke="var(--apple-orange)" stroke-width="2"/>
<path d="M100 48H323M107 43l-7 5 7 5 M316 43l7 5-7 5" stroke="var(--apple-label-2)" fill="none" stroke-width="1.7"/>
<text class="g" x="47" y="26">激发</text><text class="o" x="350" y="26">读出</text><text x="180" y="33">等待 t</text></svg>
<figcaption><b>图 6.</b> 扫描等待时间 <i>t</i>。里德堡回收法在读出前施加反向 π 脉冲。</figcaption>
</figure>
</section>
<section class="wiki-module" id="wikiMeasureBranches">
<h3>分支比测量</h3>
<p>分光荧光计数或态选择探测都可区分末态。若每个首跳末态 <i>f</i> 对应可识别的计数 <i>C</i><sub>f</sub>，扣除背景 <i>B</i><sub>f</sub>，并用总探测效率 η<sub>f</sub> 校正后归一化。</p>
<div class="eq wiki-numbered" id="wikiEq9"><math display="block" title="\widehat{\beta}_{if}=\frac{(C_f-B_f)/\eta_f}{\sum_g(C_g-B_g)/\eta_g}."><mrow><msub><mover accent="true"><mi>β</mi><mo stretchy="true">^</mo></mover><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><mfrac><mrow><mo stretchy="false">(</mo><msub><mi>C</mi><mi>f</mi></msub><mo>−</mo><msub><mi>B</mi><mi>f</mi></msub><mo stretchy="false">)</mo><mi mathvariant="normal">/</mi><msub><mi>η</mi><mi>f</mi></msub></mrow><mrow><munder><mo>∑</mo><mi>g</mi></munder><mo stretchy="false">(</mo><msub><mi>C</mi><mi>g</mi></msub><mo>−</mo><msub><mi>B</mi><mi>g</mi></msub><mo stretchy="false">)</mo><mi mathvariant="normal">/</mi><msub><mi>η</mi><mi>g</mi></msub></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq9" aria-label="公式 9">(9)</a></div>
<p>探测效率可以含收集立体角、偏振透过率和光电转换效率。暗态、光泵浦和级联会改变可见计数。Senoo 等通过态选择读出和有／无重泵测量估计分支，比较时须保留漏检与级联的影响。<sup><a href="#wikiRef5">[5]</a></sup></p>
</section>
<section class="wiki-module" id="wikiCompare">
<h3>理论、代码与实验对照</h3>
<p>比较前先对齐所制备的态、磁场、辐射温度、探测窗口和末态分组。用同一组理论跃迁率生成实验可读出的量，再按原实验的拟合区间和模型求时间常数。</p>
<table class="wiki-table"><thead><tr><th>量</th><th>对应定义或读出</th></tr></thead><tbody>
<tr><td>自然寿命 τ<sub>rad</sub></td><td>零温、自由空间下所有自发辐射率之和的倒数。</td></tr>
<tr><td>首次离开时间 τ<sub>out</sub></td><td>给定环境下，初态全部离开通道的总率倒数。</td></tr>
<tr><td><i>T</i><sub>1</sub> / <i>T</i><sub>2</sub></td><td>指定系统的布居弛豫 / 相干衰减。回流与退相干可使两者各自偏离 τ<sub>out</sub>。</td></tr>
<tr><td>实验拟合寿命</td><td>具体读出与模型给出的时间常数。光阱存活时间由原子仍被俘获的比例定义。</td></tr>
</tbody></table>
<p>若回收信号同时包含初态回流、漏检和陷阱损失，需先解多能级速率方程，再用各态的探测概率映射到观测信号。这样可以分别检验矩阵元、末态截断、辐射环境和读出模型。</p>
</section>
</section>
<section class="wiki-chapter" id="wikiReferences">
<h2>参考文献</h2>
<ol class="wiki-references">
<li id="wikiRef1">Kroeze、Kristensen 与 Pucher，<i>¹⁷¹Yb Reference Data</i>，§5.2–5.3、表 12。<a href="https://arxiv.org/abs/2509.04416v2">arXiv:2509.04416v2</a></li>
<li id="wikiRef2">Porsev、Rakhlina 与 Kozlov，<i>Electric-dipole amplitudes, lifetimes, and polarizabilities of the low-lying levels of atomic ytterbium</i>，式 (2)–(3)、表 I。<a href="https://arxiv.org/abs/physics/9903004">Phys. Rev. A 60, 2781 (1999)</a></li>
<li id="wikiRef3">Peper 等，<i>Spectroscopy and Modeling of ¹⁷¹Yb Rydberg States for High-Fidelity Two-Qubit Gates</i>。<a href="https://arxiv.org/abs/2406.01482">Phys. Rev. X 15, 011009 (2025)</a></li>
<li id="wikiRef4">Muniz 等，<i>High-Fidelity Universal Gates in the ¹⁷¹Yb Ground-State Nuclear-Spin Qubit</i>，附录 D、图 7(a)。<a href="https://arxiv.org/abs/2411.11708">PRX Quantum 6, 020334 (2025)</a></li>
<li id="wikiRef5">Senoo 等，<i>High-fidelity entanglement and coherent multi-qubit mapping in an atom array</i>，Methods 和 Extended Data 图 5。<a href="https://doi.org/10.1038/s41567-026-03258-8">Nature Physics (2026)</a></li>
</ol>
</section>
<nav class="wiki-links wiki-related" aria-label="相关数据与来源">
<a href="#pageLifetime">查看寿命与衰变数据</a>
<a href="#secCalc">查看磁子态通道</a>
<a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/hydrogen.py#L632-L732">RydCalc 源码 d17b981</a>
</nav>
`;

const examples = [
  {rates: [2, 1], note: '总速率为 3 μs⁻¹。平均等待 1/3 μs，落到末态 1 的概率是 2/3。'},
  {rates: [4, 2], note: '总速率加倍，寿命减半。实线比原来的虚线下降得更快，两条通道的比例仍为 2∶1。'},
  {rates: [1.5, 1.5], note: '总速率仍为 3 μs⁻¹，衰减曲线不变。两条通道各占一半，末态分布变了。'},
];

// SVG plot covers 0–1.2 µs horizontally and 0–100% remaining population vertically.
const plotArea = {left: 60, right: 423, bottom: 197, height: 160, endTime: 1.2};
function decayPath(totalRate) {
  const {left, right, bottom, height, endTime} = plotArea;
  const span = right - left;
  return 'M' + Array.from({length: span + 1}, (_, offset) => {
    const time = offset / span * endTime;
    const y = bottom - height * Math.exp(-totalRate * time);
    return (left + offset) + ',' + y.toFixed(3);
  }).join('L');
}

export function initLifetimeArticle(root) {
  root.innerHTML = article;
  const lifetime = getQuantity('T5', 'lifetime_ns');
  const uncertainty = Number.isFinite(lifetime?.uncertainty) ? ` ± ${lifetime.uncertainty}` : '';
  root.querySelector('#wikiD1Lifetime').textContent = Number.isFinite(lifetime?.value)
    ? `${lifetime.value}${uncertainty} ${lifetime.unit}`
    : '暂无可用数据';
  const branches = getDecayRecord('yb171-6s5d-3d1')?.branches ?? [];
  const rows = branches.map(branch => {
    const row = root.ownerDocument.createElement('tr');
    const label = root.ownerDocument.createElement('th');
    const value = root.ownerDocument.createElement('td');
    label.scope = 'row';
    label.textContent = branch.label;
    value.textContent = formatDecayBranch(branch);
    row.append(label, value);
    return row;
  });
  root.querySelector('#wikiD1Branches').append(...rows);

  // Use the database's J-reduced 1389 nm inputs and the same SI constants as the workbench.
  const wavelength = getQuantity('T5', 'wavelength_vac_nm')?.value;
  const dipole = getQuantity('T5', 'd_num')?.value;
  if (wavelength > 0 && dipole > 0 && lifetime?.value > 0) {
    const initialJ = 1;
    const omega = 2 * Math.PI * C / (wavelength * 1e-9);
    const partialRate = omega ** 3 * (dipole * EA0) ** 2
      / (3 * Math.PI * EPS0 * HBAR * C ** 3 * (2 * initialJ + 1));
    const totalRate = 1 / (lifetime.value * 1e-9);
    root.querySelector('#wikiRateWavelength').textContent = wavelength.toFixed(2);
    root.querySelector('#wikiRateDipole').textContent = dipole.toFixed(2);
    root.querySelector('#wikiRatePartial').textContent = `${(partialRate / 1e6).toFixed(2)} × 10⁶ s⁻¹`;
    root.querySelector('#wikiRateTotal').textContent = `${(totalRate / 1e6).toFixed(2)} × 10⁶ s⁻¹`;
    root.querySelector('#wikiRateBranch').textContent = `${(100 * partialRate / totalRate).toFixed(1)}%`;
  }

  const select = id => root.querySelector('#wiki' + id);
  const buttons = [...root.querySelectorAll('.segments button')];

  function showExample(index) {
    const {rates, note} = examples[index];
    const [first, second] = rates;
    const totalRate = first + second;
    const lifetime = 1 / totalRate;
    const {left, right, bottom, height, endTime} = plotArea;
    const x = left + (right - left) * lifetime / endTime;
    const y = bottom - height / Math.E;

    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    select('Sum').textContent = `Γ = ${first} + ${second} = ${totalRate} μs⁻¹`;
    select('Life').textContent = `τ = ${lifetime.toFixed(3)} μs`;
    rates.forEach((rate, channel) => {
      const number = channel + 1;
      select('A' + number).setAttribute('stroke-width', 2 * rate);
      select('Rate' + number).textContent = `${['A₁', 'A₂'][channel]} = ${rate}`;
      select('B' + number).textContent = `${Number((100 * rate / totalRate).toFixed(1))}%`;
    });
    const path = decayPath(totalRate);
    select('Curve').setAttribute('d', path);
    select('Shade').setAttribute('d', `${path}L${right} ${bottom}H${left}Z`);
    select('Ref').setAttribute('d', index === 1 ? decayPath(3) : '');
    select('Dot').setAttribute('cx', x);
    select('Dot').setAttribute('cy', y);
    select('Tau').setAttribute('x', x + 8);
    select('Marks').setAttribute('d', `M${left} ${y}H${x}V${bottom}`);
    select('Conclusion').textContent = note;
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => showExample(index)));
  showExample(0);
}
