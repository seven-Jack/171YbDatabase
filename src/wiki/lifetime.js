import { getQuantity } from '../data/catalog.js';
import { formatDecayBranch } from '../ui/decay-details.js';
import { d1Example, d1Rate } from './d1.js';
import {
  cascadeDiagram, density, firstJump, hyperfineDiagram, initFirstJump,
  initRydbergPicture, rydbergJumpSequence, rydbergPicture, waitingTimeDiagram,
} from './figures.js';

const example = d1Example();
const firstBranch = example.lines[0].branch.value;
const decayedAtLifetime = 1000 * (1 - Math.exp(-1));
// Static article markup with MathML equations and local diagrams.
const article = String.raw`
<header class="docs-article docs-page-heading" id="wikiIntro">
<h1 class="section-title" id="wikiLifetimeTitle">原子寿命与分支比</h1>
<p class="docs-lead">把 ¹⁷¹Yb 制备到 ³D₁ 态后，平均要等多久才会发出第一个光子？发光后原子会落到哪个能级？从一次自发辐射出发，推导寿命和分支比，再用 556 nm 荧光检验寿命。</p>
</header>
<nav class="wiki-contents" aria-labelledby="wikiContentsTitle">
<h2 id="wikiContentsTitle">目录</h2>
<ol>
<li><a href="#wikiDerive">物理图像</a>
  <ol><li><a href="#wikiEmission">³D₁ 的自发辐射</a></li>
  <li><a href="#wikiLifetimeMeaning">等待时间与末态概率</a></li></ol>
</li>
<li><a href="#wikiTheory">概率与速率方程</a>
  <ol><li><a href="#wikiFlow">单通道速率与总衰变率</a></li>
  <li><a href="#wikiProbability">寿命与分支比的推导</a></li></ol>
</li>
<li><a href="#wikiQuantum">量子力学基础</a>
  <ol><li><a href="#wikiRate">自发辐射与 Einstein A 系数</a></li>
  <li><a href="#wikiDipole">矩阵元与角动量</a></li></ol>
</li>
<li><a href="#wikiApplication">¹⁷¹Yb 计算与实验</a>
  <ol><li><a href="#wikiYb">三条通道的数值计算</a></li>
  <li><a href="#wikiExperiment">级联荧光与分支测量</a></li></ol>
</li>
</ol>
<div class="wiki-extra"><a href="#wikiFurther">拓展阅读</a>
<ol><li><a href="#wikiLinewidth">自然线宽</a></li><li><a href="#wikiRydberg">里德堡态的寿命与分支比</a></li>
<li><a href="#wikiThermal">黑体辐射</a></li><li><a href="#wikiCompute">RydCalc 实现</a></li></ol>
<a href="#wikiReferences">参考文献</a></div>
</nav>

<section class="wiki-chapter" id="wikiDerive">
<h2>一、物理图像</h2>
<section class="wiki-module" id="wikiEmission">
<h3>1. ³D₁ 的自发辐射</h3>
<p>设每次实验都把一个 ¹⁷¹Yb 原子制备在 6s5d ³D₁，关掉制备光后让它自由衰变。图 1 画出三条低能电偶极（E1）通道，分别通往 ³P₀、³P₁ 和 ³P₂。</p>
<p>每个原子第一次发光时只走一条通道。重复制备和观察，就能为每次实验记下两个量，即光子发射的时刻和原子到达的能级。对于里德堡态，吸收热光子也能让原子离开初态。<a href="#wikiRydbergPicture">看里德堡态如何计时和统计分支</a></p>
${firstJump}
</section>
<section class="wiki-module" id="wikiLifetimeMeaning">
<h3>2. 等待时间与末态概率</h3>
<dl class="wiki-meaning">
  <dt>寿命 τ · 布居衰减的时间常数</dt>
  <dd>当激发态自由衰变、布居按指数下降时，寿命 τ<sub>i</sub> 是衰减的时间常数。若初态布居为 <i>N</i><sub>i</sub>(0)，则 <i>N</i><sub>i</sub>(<i>t</i>) = <i>N</i><sub>i</sub>(0)e<sup>−<i>t</i>/τ<sub>i</sub></sup>。经过一个寿命，布居降到初始值的 1/e，约为 36.8%。在同一指数衰变模型下，τ<sub>i</sub> 也等于单个原子从制备到首次衰变的平均等待时间。Fitzpatrick 的《Quantum Mechanics》以氢原子 2P 态为例，将这一平均寿命写成自发跃迁速率的倒数。<sup><a href="#wikiRef7">[7]</a></sup></dd>
  <dd>只考虑自发辐射时，辐射寿命是所有向下自发辐射速率之和的倒数。本站采用的 ¹⁷¹Yb ³D₁ 辐射寿命汇编值为 <strong id="wikiD1Lifetime"></strong>。<sup><a href="#wikiRef8">[8]</a> <a href="#wikiRef1">[1]</a></sup></dd>
</dl>

<h4 id="wikiWaitingExample">给 1,000 个原子计时</h4>
<p>把 1,000 个原子同时制备到 ³D₁，记录每个原子第一次发光前等了多久。以寿命 ${example.lifetime.value} ns 为例，指数衰变模型预计，一个寿命后约有 368 个原子仍在 ³D₁（橙线）。</p>
${waitingTimeDiagram(example.lifetime.value)}
<p>横着加每个原子的等待时间，或竖着加每小段的「剩余原子数 × 时长」，算的都是同一片阴影。把整条曲线下的面积除以 1,000，就得到平均等待时间。在指数衰变模型中，它恰好等于寿命 τ<sub>i</sub>。<a href="#wikiEq2">查看公式推导</a></p>

<dl class="wiki-meaning">
  <dt>分支比 β · 首次衰变走某条通道的概率</dt>
  <dd>原子从初态 <i>i</i> 第一次衰变时，落到末态 <i>f</i> 的概率就是该通道的分支比 β<sub>if</sub>。只考虑自发辐射时，它等于这条通道的自发跃迁速率除以总自发跃迁速率。<sup><a href="#wikiRef8">[8]</a></sup></dd>
</dl>

<h4 id="wikiBranchingExample">给同一批 1,000 个原子记下去向</h4>
<p>这次记录每个原子第一次离开 ³D₁ 时去了哪里。等到全部衰变后，用各通道的计数除以 1,000。比如理论预计约有 ${Math.round(1000 * firstBranch)} 个原子先到 ³P₀，对应的分支比约为 ${(100 * firstBranch).toFixed(1)}%。如果一个原子先到 ³P₁，后来又到 ¹S₀，就把这次首跳记入 ³P₁。</p>
<table class="wiki-table wiki-branch-table">
  <caption>弱场下 ³D₁ 的三条低能 E1 理论分支，已合计末态的超精细与磁子态分量。人数按中心值估算。<sup><a href="#wikiRef1">[1]</a> <a href="#wikiRef2">[2]</a></sup></caption>
  <thead><tr><th scope="col">首跳末态</th><th scope="col">分支比</th><th scope="col">每 1,000 个首跳预计人数</th></tr></thead><tbody id="wikiD1Branches"></tbody>
</table>
<p>若只等一个寿命（${example.lifetime.value} ns），预计已有约 ${Math.round(decayedAtLifetime)} 个原子衰变，其中约 ${Math.round(decayedAtLifetime * firstBranch)} 个先到 ³P₀。此时用这两项计数相除，约为 63.8%。在恒定速率模型里，等待时间改变的是已衰变的数量，各首跳通道在其中的比例保持不变。<a href="#wikiD1Example">在图 1 调整等待时间</a> · <a href="#wikiEq3">查看公式推导</a></p>
</section>
</section>

<section class="wiki-chapter" id="wikiTheory">
<h2>二、概率与速率方程</h2>
<section class="wiki-module" id="wikiFlow">
<h3>3. 单通道速率与总衰变率</h3>
<h4>从一个原子到一群原子</h4>
<p>设原子仍在初态 <i>i</i>，在接下来很短的时间 d<i>t</i> 内通过通道 <i>f</i> 离开的概率约为 <i>A</i><sub>if</sub> d<i>t</i>。速率 <i>A</i><sub>if</sub> 用 s⁻¹ 表示，乘以时间才得到概率。</p>
<p>记首次发光时刻为 <i>T</i>，首跳末态为 <i>X</i>。恒定的 <i>A</i><sub>if</sub> 表示在已经等了 <i>t</i> 的条件下，单位时间内走这条通道的概率。记 <i>P</i><sub>i</sub>(<i>t</i>) = Pr(<i>T</i> &gt; <i>t</i>)。</p>
<div class="eq long"><math display="block" title="\begin{aligned}&amp;\Pr(t&lt;T\le t+dt,\ X=f\mid T>t)\\&amp;\quad=A_{if}\,dt+o(dt).\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mi>Pr</mi><mo>⁡</mo><mo stretchy="false">(</mo><mi>t</mi><mo>&lt;</mo><mi>T</mi><mo>≤</mo><mi>t</mi><mo>+</mo><mi>d</mi><mi>t</mi><mo separator="true">,</mo><mtext> </mtext><mi>X</mi><mo>=</mo><mi>f</mi><mo>∣</mo><mi>T</mi><mo>&gt;</mo><mi>t</mi><mo stretchy="false">)</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mspace width="1em"/><mo>=</mo><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mtext> </mtext><mi>d</mi><mi>t</mi><mo>+</mo><mi>o</mi><mo stretchy="false">(</mo><mi>d</mi><mi>t</mi><mo stretchy="false">)</mo><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>其中 <i>o</i>(d<i>t</i>) 除以 d<i>t</i> 后趋于零。乘以仍留在初态的概率，就得到相对于起始全体原子的概率增量。把它除以 d<i>t</i> 并取极限，得到流向末态 <i>f</i> 的概率密度 <i>p</i><sub>f</sub>。</p>
<div class="eq long"><math display="block" title="p_f(t)=A_{if}P_i(t),\quad p(t)=\sum_f p_f(t)."><mrow><msub><mi>p</mi><mi>f</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo>=</mo><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo separator="true">,</mo><mspace width="1em"/><mi>p</mi><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo>=</mo><munder><mo>∑</mo><mi>f</mi></munder><msub><mi>p</mi><mi>f</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mi mathvariant="normal">.</mi></mrow></math></div>
<figure class="wiki-figure">
<svg viewBox="0 0 420 140" role="img" aria-label="初态概率分别以 A 零、A 一、A 二乘以初态布居的速率流向三个三重 P 态">
<g text-anchor="middle">
<text class="label" x="210" y="22">³D₁　Pᵢ(t)</text>
<path d="M210 30V95M60 95V51H360V95" stroke="var(--apple-label-2)" fill="none" stroke-width="2"/>
<path d="M60 104l-6-12h12ZM210 104l-6-12h12ZM360 104l-6-12h12Z" fill="var(--apple-label-2)"/>
<text x="104" y="80" class="g">A₀ Pᵢ</text><text x="254" y="80" class="o">A₁ Pᵢ</text><text x="317" y="80" fill="currentColor">A₂ Pᵢ</text>
<text x="60" y="127">³P₀</text><text x="210" y="127">³P₁</text><text x="360" y="127">³P₂</text></g></svg>
<figcaption>每秒流出的总概率等于三个分量之和。对 ³D₁，Γ = <i>A</i>₀ + <i>A</i>₁ + <i>A</i>₂。</figcaption>
</figure>
<h4>为什么初态布居按指数下降？</h4>
<p>这里考虑自由空间中的自发辐射，忽略其他衰变机制。关闭制备光后，假定没有回流、各通道速率恒定。由于不同首跳末态互斥，短时间内初态概率的减少量等于各通道流出的概率之和。</p>
<div class="eq long"><math display="block" title="P_i(t+dt)-P_i(t)=-P_i(t)\sum_f A_{if}\,dt+o(dt)."><mrow><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo>+</mo><mi>d</mi><mi>t</mi><mo stretchy="false">)</mo><mo>−</mo><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo>=</mo><mo>−</mo><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><munder><mo>∑</mo><mi>f</mi></munder><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mtext> </mtext><mi>d</mi><mi>t</mi><mo>+</mo><mi>o</mi><mo stretchy="false">(</mo><mi>d</mi><mi>t</mi><mo stretchy="false">)</mo><mi mathvariant="normal">.</mi></mrow></math></div>
<p>两边除以 d<i>t</i> 并令它趋于零。再分离变量，从 0 到 <i>t</i> 积分，有 ln <i>P</i><sub>i</sub>(<i>t</i>) − ln <i>P</i><sub>i</sub>(0) = −Γ<sub>i</sub><i>t</i>。</p>
<div class="eq wiki-numbered" id="wikiEq1"><math display="block" title="\begin{aligned}\Gamma_i&amp;=\sum_f A_{if},\qquad \dot P_i=-\Gamma_iP_i,\\ P_i(0)&amp;=1\quad\Rightarrow\quad P_i(t)=e^{-\Gamma_i t}.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><munder><mo>∑</mo><mi>f</mi></munder><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo separator="true">,</mo><mspace width="2em"/><msub><mover accent="true"><mi>P</mi><mo>˙</mo></mover><mi>i</mi></msub><mo>=</mo><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><msub><mi>P</mi><mi>i</mi></msub><mo separator="true">,</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mn>0</mn><mo stretchy="false">)</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mn>1</mn><mspace width="1em"/><mo>⇒</mo><mspace width="1em"/><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo>=</mo><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>t</mi></mrow></msup><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math><a class="wiki-eqno" href="#wikiEq1" aria-label="公式 1">(1)</a></div>
</section>
<section class="wiki-module" id="wikiProbability">
<h3>4. 寿命与分支比的推导</h3>
<h4>对衰变时刻求平均</h4>
<p>到 <i>t</i> 为止已经衰变的概率是 1 − <i>P</i><sub>i</sub>(<i>t</i>)。对时间求导，得到首次衰变的时间概率密度 −<i>P</i>′<sub>i</sub>(<i>t</i>)。把等待时间 <i>t</i> 乘以这个密度并积分，得到平均值。</p>
<div class="eq long"><math display="block" title="p(t)=-\frac{dP_i}{dt}=\Gamma_i e^{-\Gamma_i t}."><mrow><mi>p</mi><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo>=</mo><mo>−</mo><mfrac><mrow><mi>d</mi><msub><mi>P</mi><mi>i</mi></msub></mrow><mrow><mi>d</mi><mi>t</mi></mrow></mfrac><mo>=</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>t</mi></mrow></msup><mi mathvariant="normal">.</mi></mrow></math></div>
<div class="eq wiki-numbered" id="wikiEq2"><math display="block" title="\tau_i=\int_0^\infty t\,\Gamma_i e^{-\Gamma_it}\,dt=1/\Gamma_i."><mrow><msub><mi>τ</mi><mi>i</mi></msub><mo>=</mo><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><mi>t</mi><mtext> </mtext><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>t</mi></mrow></msup><mtext> </mtext><mi>d</mi><mi>t</mi><mo>=</mo><mn>1</mn><mi mathvariant="normal">/</mi><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq2" aria-label="公式 2">(2)</a></div>
<p>分部积分时，边界项 [−<i>t</i>e<sup>−Γ<sub>i</sub><i>t</i></sup>]<sub>0</sub><sup>∞</sup> 为零，剩下的积分是 ∫<sub>0</sub><sup>∞</sup> <i>P</i><sub>i</sub>(<i>t</i>) d<i>t</i> = 1/Γ<sub>i</sub>。因此，等到平均等待时间 τ<sub>i</sub> 时，初态还剩 1/e ≈ 36.8%。剩余 50% 的时间是半衰期 <i>t</i><sub>1/2</sub> = τ<sub>i</sub> ln 2。</p>
${density}
<h4>对同一个末态的所有到达时刻求和</h4>
<p>任意时刻经通道 <i>f</i> 离开的概率密度为 <i>P</i><sub>i</sub>(<i>t</i>)<i>A</i><sub>if</sub>。把所有等待时间的贡献相加。</p>
<div class="eq wiki-numbered" id="wikiEq3"><math display="block" title="\beta_{if}=\int_0^\infty A_{if} P_i(t)\,dt=A_{if}/\Gamma_i."><mrow><msub><mi>β</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><msub><mi>P</mi><mi>i</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mtext> </mtext><mi>d</mi><mi>t</mi><mo>=</mo><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mi mathvariant="normal">/</mi><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq3" aria-label="公式 3">(3)</a></div>
<p>合并几个末态时，先对组内速率求和，再除以同一个总速率。若实验获得同一初态、同一条件下的总寿命和分支比，也可以反推出绝对分通道速率 <i>A</i><sub>if</sub> = β<sub>if</sub>/τ<sub>i</sub>。</p>
<p>如果只等到 <i>t</i>，积分上限也要改成 <i>t</i>。用 <i>u</i> 表示积分中的时刻，就得到图 1 用来计数的公式。</p>
<div class="eq long"><math display="block" title="\begin{aligned}\Pr(T\le t,X=f)&amp;=\int_0^t A_{if}e^{-\Gamma_i u}\,du\\&amp;=\beta_{if}(1-e^{-t/\tau_i}).\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mi>Pr</mi><mo>⁡</mo><mo stretchy="false">(</mo><mi>T</mi><mo>≤</mo><mi>t</mi><mo separator="true">,</mo><mi>X</mi><mo>=</mo><mi>f</mi><mo stretchy="false">)</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><msubsup><mo>∫</mo><mn>0</mn><mi>t</mi></msubsup><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>u</mi></mrow></msup><mtext> </mtext><mi>d</mi><mi>u</mi></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><msub><mi>β</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>t</mi><mi mathvariant="normal">/</mi><msub><mi>τ</mi><mi>i</mi></msub></mrow></msup><mo stretchy="false">)</mo><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>对所有末态求和得到 1 − <i>P</i><sub>i</sub>(<i>t</i>)。让时间趋于无穷，便有 ∑<sub>f</sub> β<sub>if</sub> = 1。如果末态继续衰变，累计到达次数仍保留每次首跳的记录，但该态当下的布居会减少。</p>
<table class="wiki-table"><caption>由同一组通道速率得到的四个量</caption><thead><tr><th>物理量</th><th>关系式</th><th>单位</th></tr></thead><tbody>
<tr><th scope="row">总衰变率</th><td>Γ = ∑<sub>f</sub> A<sub>if</sub></td><td>s⁻¹</td></tr>
<tr><th scope="row">寿命</th><td>τ = 1 / Γ</td><td>s</td></tr>
<tr><th scope="row">分支比</th><td>β<sub>if</sub> = A<sub>if</sub> / Γ</td><td>无量纲</td></tr>
<tr><th scope="row">单通道速率</th><td>A<sub>if</sub> = β<sub>if</sub> / τ</td><td>s⁻¹</td></tr>
</tbody></table>
<h4>改变速率，寿命和分支比怎样变？</h4>
<p>用一个假设的双通道原子做手算。令 <i>A</i><sub>1</sub> = 2 μs⁻¹、<i>A</i><sub>2</sub> = 1 μs⁻¹。在 1 ns 内，仍在初态的原子沿两条通道离开的概率分别约为 0.2% 和 0.1%。若此刻有 3000 个原子还在初态，预计分别有 6 个和 3 个离开。</p>
<figure class="wiki-example" aria-labelledby="wikiDemoCaption">
<figcaption id="wikiDemoCaption"><b>图 3.</b> 切换速率，比较剩余布居与分支比。蓝点对应 <i>t</i> = τ，此时初态剩余 1/e。</figcaption>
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
<p>在初始速率下，若两个末态均稳定，其布居等于已衰变的总比例 1 − <i>P</i><sub>i</sub>(<i>t</i>) 乘以各自的分支比。当 <i>t</i> = τ<sub>i</sub> 时，初态还有约 36.8%，两个末态分别积累约 42.1% 和 21.1%，三者合计 100%。</p>
</section>
</section>

<section class="wiki-chapter" id="wikiQuantum">
<h2>三、量子力学基础</h2>
<section class="wiki-module" id="wikiRate">
<h3>5. 自发辐射与 Einstein A 系数</h3>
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
<figcaption><b>图 4.</b> 原子跃迁到较低能态，场从真空变为单光子态。能级间距仅作示意。</figcaption>
</figure>

<h4>二、先算一个光子模式的跃迁振幅</h4>
<p>光波长远大于原子的空间尺度时，可以用原子中心处的电场代替原子各处的电场。电偶极相互作用为 <i>H</i>′ = −<b>d</b>·<b>E</b>。记 <b>d</b><sub>fi</sub> = ⟨<i>f</i>|<b>d</b>|<i>i</i>⟩。对体积 <i>V</i> 中的一个平面波模式，用波矢 <b>k</b> 和横向偏振 λ 标记。真空到单光子态的电场矩阵元含因子 √[ℏω<sub>k</sub>/(2ε₀<i>V</i>)]。</p>
<p>取原子中心为原点。在相互作用绘景中，电场的产生部分把真空变成单光子态。对一个归一化偏振矢量 ε，在 <i>t</i> = 0 时有</p>
<div class="eq long"><math display="block" title="\hat{\mathbf E}^{(-)}_{\mathbf k\lambda}=-i\sqrt{\frac{\hbar\omega_k}{2\varepsilon_0 V}}\,\boldsymbol\epsilon_{\mathbf k\lambda}^*a^\dagger_{\mathbf k\lambda}."><mrow><msubsup><mover accent="true"><mi mathvariant="bold">E</mi><mo>^</mo></mover><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow><mrow><mo stretchy="false">(</mo><mo>−</mo><mo stretchy="false">)</mo></mrow></msubsup><mo>=</mo><mo>−</mo><mi>i</mi><msqrt><mfrac><mrow><mi mathvariant="normal">ℏ</mi><msub><mi>ω</mi><mi>k</mi></msub></mrow><mrow><mn>2</mn><msub><mi>ε</mi><mn>0</mn></msub><mi>V</mi></mrow></mfrac></msqrt><mtext> </mtext><msubsup><mi mathvariant="bold-italic">ϵ</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow><mo>∗</mo></msubsup><msubsup><mi>a</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow><mo>†</mo></msubsup><mi mathvariant="normal">.</mi></mrow></math></div>
<p>湮灭部分作用在真空上为零。把产生部分代入相互作用哈密顿量，原子与场的矩阵元可以分开计算。</p>
<div class="eq long"><math display="block" title="\begin{aligned} \mathcal M_{\mathbf k\lambda}&amp;=\langle f;1_{\mathbf k\lambda}|H'|i;0\rangle,\\ |\mathcal M_{\mathbf k\lambda}|^2&amp;=\frac{\hbar\omega_k}{2\varepsilon_0 V} \left|\boldsymbol\epsilon_{\mathbf k\lambda}^{*}\cdot\mathbf d_{fi}\right|^2. \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mi mathvariant="script">M</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mo stretchy="false">⟨</mo><mi>f</mi><mo separator="true">;</mo><msub><mn>1</mn><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub><mi mathvariant="normal">∣</mi><msup><mi>H</mi><mo mathvariant="normal" lspace="0em" rspace="0em">′</mo></msup><mi mathvariant="normal">∣</mi><mi>i</mi><mo separator="true">;</mo><mn>0</mn><mo stretchy="false">⟩</mo><mo separator="true">,</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mi mathvariant="normal">∣</mi><msub><mi mathvariant="script">M</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mfrac><mrow><mi mathvariant="normal">ℏ</mi><msub><mi>ω</mi><mi>k</mi></msub></mrow><mrow><mn>2</mn><msub><mi>ε</mi><mn>0</mn></msub><mi>V</mi></mrow></mfrac><msup><mrow><mo fence="true">∣</mo><msubsup><mi mathvariant="bold-italic">ϵ</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow><mo lspace="0em" rspace="0em">∗</mo></msubsup><mo>⋅</mo><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><mo fence="true">∣</mo></mrow><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>点积挑出偶极矩阵元沿该偏振方向的分量。同一个偶极向不同方向发光时，耦合强度因此不同。</p>

<h4>三、费米黄金律怎样把振幅变成速率</h4>
<p>一阶微扰振幅来自各时刻的相干累加。若初末能量差与光子能量匹配，各时刻的相位就一致。失谐时，相位随时间转动，贡献部分抵消。自由空间的模式足够密集时，费米黄金律将这种共振选频写成能量 δ 函数。对不同光子模式的速率求和，得到通往指定原子末态的 <i>A</i><sub>if</sub>。</p>
<div class="eq long"><math display="block" title="\begin{aligned} A_{if}=\frac{2\pi}{\hbar}\sum_{\mathbf k,\lambda} &amp;|\mathcal M_{\mathbf k\lambda}|^2\\[-2pt] &amp;\times\delta(E_i-E_f-\hbar\omega_k). \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><mfrac><mrow><mn>2</mn><mi>π</mi></mrow><mi mathvariant="normal">ℏ</mi></mfrac><munder><mo>∑</mo><mrow><mi mathvariant="bold">k</mi><mo separator="true">,</mo><mi>λ</mi></mrow></munder></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mi mathvariant="normal">∣</mi><msub><mi mathvariant="script">M</mi><mrow><mi mathvariant="bold">k</mi><mi>λ</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>×</mo><mi>δ</mi><mo stretchy="false">(</mo><msub><mi>E</mi><mi>i</mi></msub><mo>−</mo><msub><mi>E</mi><mi>f</mi></msub><mo>−</mo><mi mathvariant="normal">ℏ</mi><msub><mi>ω</mi><mi>k</mi></msub><mo stretchy="false">)</mo><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<details open><summary>从有限时间的跃迁概率到黄金律</summary>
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
<div class="eq long"><math display="block" title="\int_0^\infty\!\omega^3\delta(E_i-E_f-\hbar\omega)\,d\omega=\frac{\omega_{if}^3}{\hbar}."><mrow><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><mtext> ⁣</mtext><msup><mi>ω</mi><mn>3</mn></msup><mi>δ</mi><mo stretchy="false">(</mo><msub><mi>E</mi><mi>i</mi></msub><mo>−</mo><msub><mi>E</mi><mi>f</mi></msub><mo>−</mo><mi mathvariant="normal">ℏ</mi><mi>ω</mi><mo stretchy="false">)</mo><mtext> </mtext><mi>d</mi><mi>ω</mi><mo>=</mo><mfrac><msubsup><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow><mn>3</mn></msubsup><mi mathvariant="normal">ℏ</mi></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<div class="eq long"><math display="block" title="\begin{aligned} A_{if} &amp;=\frac{2\pi}{\hbar}\frac{\hbar\omega_{if}}{2\varepsilon_0 V} \frac{V\omega_{if}^{2}}{(2\pi)^3c^3}\\ &amp;\quad\times\frac{8\pi}{3}|\mathbf d_{fi}|^2\frac{1}{\hbar} =\frac{\omega_{if}^3|\mathbf d_{fi}|^2}{3\pi\varepsilon_0\hbar c^3}. \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mfrac><mrow><mn>2</mn><mi>π</mi></mrow><mi mathvariant="normal">ℏ</mi></mfrac><mfrac><mrow><mi mathvariant="normal">ℏ</mi><msub><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub></mrow><mrow><mn>2</mn><msub><mi>ε</mi><mn>0</mn></msub><mi>V</mi></mrow></mfrac><mfrac><mrow><mi>V</mi><msubsup><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow><mn>2</mn></msubsup></mrow><mrow><mo stretchy="false">(</mo><mn>2</mn><mi>π</mi><msup><mo stretchy="false">)</mo><mn>3</mn></msup><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mspace width="1em"/><mo>×</mo><mfrac><mrow><mn>8</mn><mi>π</mi></mrow><mn>3</mn></mfrac><mi mathvariant="normal">∣</mi><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mfrac><mn>1</mn><mi mathvariant="normal">ℏ</mi></mfrac><mo>=</mo><mfrac><mrow><msubsup><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow><mn>3</mn></msubsup><mi mathvariant="normal">∣</mi><msub><mi mathvariant="bold">d</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow><mrow><mn>3</mn><mi>π</mi><msub><mi>ε</mi><mn>0</mn></msub><mi mathvariant="normal">ℏ</mi><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>量子化体积 <i>V</i> 抵消。用三个球分量 <i>d</i><sub>q</sub> 表示偶极矢量的模平方，即得式 (4)。</p>
<div class="eq wiki-numbered" id="wikiEq4"><math display="block" title="A_{if}=\frac{\omega_{if}^3}{3\pi\varepsilon_0\hbar c^3}\sum_{q=-1}^1|\langle f|d_q|i\rangle|^2."><mrow><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><mfrac><msubsup><mi>ω</mi><mrow><mi>i</mi><mi>f</mi></mrow><mn>3</mn></msubsup><mrow><mn>3</mn><mi>π</mi><msub><mi>ε</mi><mn>0</mn></msub><mi mathvariant="normal">ℏ</mi><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac><munderover><mo>∑</mo><mrow><mi>q</mi><mo>=</mo><mo>−</mo><mn>1</mn></mrow><mn>1</mn></munderover><mi mathvariant="normal">∣</mi><mo stretchy="false">⟨</mo><mi>f</mi><mi mathvariant="normal">∣</mi><msub><mi>d</mi><mi>q</mi></msub><mi mathvariant="normal">∣</mi><mi>i</mi><mo stretchy="false">⟩</mo><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq4" aria-label="公式 4">(4)</a></div>
<p>式 (4) 适用于自由空间真空中的电偶极发射，初态和末态均指定到磁子态。对每个原子末态应用该式时，光子方向和偏振已经求和。角频率用 rad/s，磁子态间的偶极矩阵元用 C·m，计算结果用 s⁻¹。频率翻倍、矩阵元保持相同时，速率变为八倍。<sup><a href="#wikiRef2">[2]</a></sup></p>
</section>
<section class="wiki-module" id="wikiDipole">
<h3>6. 电偶极矩阵元与角动量</h3>
<h4>从电子波函数到选择定则</h4>
<p>在单电子中心场中，ψ<sub>nℓm</sub> = <i>R</i><sub>nℓ</sub>(<i>r</i>)<i>Y</i><sub>ℓm</sub>，电偶极算符的球分量为 −<i>erC</i><sup>(1)</sup><sub>q</sub>。矩阵元分解为径向和角向积分。</p>
<div class="eq wiki-numbered" id="wikiEq5"><math display="block" title="\langle f|d_q|i\rangle=-e\int_0^\infty R_f^*rR_i\,r^2dr\;\langle Y_f|C_q^{(1)}|Y_i\rangle."><mrow><mo stretchy="false">⟨</mo><mi>f</mi><mi mathvariant="normal">∣</mi><msub><mi>d</mi><mi>q</mi></msub><mi mathvariant="normal">∣</mi><mi>i</mi><mo stretchy="false">⟩</mo><mo>=</mo><mo>−</mo><mi>e</mi><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><msubsup><mi>R</mi><mi>f</mi><mo>∗</mo></msubsup><mi>r</mi><msub><mi>R</mi><mi>i</mi></msub><mtext> </mtext><msup><mi>r</mi><mn>2</mn></msup><mi>d</mi><mi>r</mi><mtext>  </mtext><mo stretchy="false">⟨</mo><msub><mi>Y</mi><mi>f</mi></msub><mi mathvariant="normal">∣</mi><msubsup><mi>C</mi><mi>q</mi><mrow><mo stretchy="false">(</mo><mn>1</mn><mo stretchy="false">)</mo></mrow></msubsup><mi mathvariant="normal">∣</mi><msub><mi>Y</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq5" aria-label="公式 5">(5)</a></div>
<p>径向积分决定波函数重叠。角积分要求宇称改变，单电子有 Δℓ = ±1，原子总角动量满足 Δ<i>J</i>、Δ<i>F</i> = 0, ±1，排除 0 ↔ 0。球分量 <i>q</i> = <i>m</i><sub>f</sub> − <i>m</i><sub>i</sub>。</p>
<p>这里的 <i>q</i> = 0, ±1 指原子偶极算符的球分量，发射光子的角动量在量子化轴上的投影为 −<i>q</i>ℏ。在纯 LS 耦合下，电偶极算符不改变自旋，Δ<i>S</i> = 0。³D₁ 和 ³P<sub>J</sub> 分别为偶、奇宇称，三个 <i>J</i> 值都满足选择定则。¹P₁ 的能量高于 ³D₁，不能通过自发发射到达。</p>
<p>Yb 的两个价电子可用反对称化的 LS 或 jj 耦合组态展开。到同一末态的组态振幅按相位相加，再取模平方。不同正交末态的速率直接相加。绝对约化矩阵元需要原子结构计算或独立测量。<sup><a href="#wikiRef2">[2]</a></sup></p>
<h4>用 3-j 和 6-j 符号分解磁子态</h4>
<p>电子轨道角动量和自旋耦合成 <i>J</i>，再与核自旋 <i>I</i> 耦合为 <i>F</i>。Wigner–Eckart 定理将磁子态权重写成 3-j 符号。</p>
<div class="eq wiki-numbered" id="wikiEq6"><math display="block" title="\begin{aligned}\langle F_fm_f|d_q|F_im_i\rangle &amp;=(-1)^{F_f-m_f}\\[-3pt] &amp;\quad \times\begin{pmatrix}F_f&amp;1&amp;F_i\\-m_f&amp;q&amp;m_i\end{pmatrix} \langle F_f\Vert d\Vert F_i\rangle.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mo stretchy="false">⟨</mo><msub><mi>F</mi><mi>f</mi></msub><msub><mi>m</mi><mi>f</mi></msub><mi mathvariant="normal">∣</mi><msub><mi>d</mi><mi>q</mi></msub><mi mathvariant="normal">∣</mi><msub><mi>F</mi><mi>i</mi></msub><msub><mi>m</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mo stretchy="false">(</mo><mo>−</mo><mn>1</mn><msup><mo stretchy="false">)</mo><mrow><msub><mi>F</mi><mi>f</mi></msub><mo>−</mo><msub><mi>m</mi><mi>f</mi></msub></mrow></msup></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mspace width="1em"/><mo>×</mo><mrow><mo fence="true">(</mo><mtable rowspacing="0.16em" columnalign="center center center" columnspacing="1em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mn>1</mn></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>i</mi></msub></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><mrow><mo>−</mo><msub><mi>m</mi><mi>f</mi></msub></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>q</mi></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>m</mi><mi>i</mi></msub></mstyle></mtd></mtr></mtable><mo fence="true">)</mo></mrow><mo stretchy="false">⟨</mo><msub><mi>F</mi><mi>f</mi></msub><mi mathvariant="normal">∥</mi><mi>d</mi><mi mathvariant="normal">∥</mi><msub><mi>F</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math><a class="wiki-eqno" href="#wikiEq6" aria-label="公式 6">(6)</a></div>
<p>当核自旋是旁观者时，6-j 符号连接电子和超精细约化矩阵元。</p>
<div class="eq"><math display="block" title="\begin{aligned}|\langle F_f\Vert d\Vert F_i\rangle|^2 &amp;=(2F_f+1)(2F_i+1)\\ &amp;\quad\times\begin{Bmatrix}J_f&amp;F_f&amp;I\\F_i&amp;J_i&amp;1\end{Bmatrix}^{2} |\langle J_f\Vert d\Vert J_i\rangle|^2.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mi mathvariant="normal">∣</mi><mo stretchy="false">⟨</mo><msub><mi>F</mi><mi>f</mi></msub><mi mathvariant="normal">∥</mi><mi>d</mi><mi mathvariant="normal">∥</mi><msub><mi>F</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mo stretchy="false">(</mo><mn>2</mn><msub><mi>F</mi><mi>f</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo><mo stretchy="false">(</mo><mn>2</mn><msub><mi>F</mi><mi>i</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mspace width="1em"/><mo>×</mo><msup><mrow><mo fence="true">{</mo><mtable rowspacing="0.16em" columnalign="center center center" columnspacing="1em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>J</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>I</mi></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>J</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mn>1</mn></mstyle></mtd></mtr></mtable><mo fence="true">}</mo></mrow><mn>2</mn></msup><mi mathvariant="normal">∣</mi><mo stretchy="false">⟨</mo><msub><mi>J</mi><mi>f</mi></msub><mi mathvariant="normal">∥</mi><mi>d</mi><mi mathvariant="normal">∥</mi><msub><mi>J</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>固定 <i>m</i><sub>i</sub> 和 <i>F</i><sub>f</sub>，对所有 <i>m</i><sub>f</sub> 与 <i>q</i> 求和时，3-j 平方之和为 1/(2<i>F</i><sub>i</sub>+1)。若各分量的频率差不可忽略，应逐条计算速率。</p>
<p>¹⁷¹Yb 的核自旋 <i>I</i> = 1/2，<i>F</i> 从 |<i>J</i> − <i>I</i>| 取到 <i>J</i> + <i>I</i>。³D₁ 和 ³P₁ 各有 <i>F</i> = 1/2、3/2，³P₀ 只有 1/2，³P₂ 有 3/2、5/2。令 <i>D</i><sub>J</sub> = ⟨³P<sub>J</sub>‖<i>d</i>‖³D₁⟩，将上式代回式 (6)。</p>
<div class="eq long"><math display="block" title="\begin{aligned}\sum_{m_f,q}|\langle F_f m_f|d_q|F_i m_i\rangle|^2\\=(2F_f+1)\begin{Bmatrix}J&amp;F_f&amp;I\\F_i&amp;J_i&amp;1\end{Bmatrix}^{2}|D_J|^2.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right" columnspacing=""><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><munder><mo>∑</mo><mrow><msub><mi>m</mi><mi>f</mi></msub><mo separator="true">,</mo><mi>q</mi></mrow></munder><mi mathvariant="normal">∣</mi><mo stretchy="false">⟨</mo><msub><mi>F</mi><mi>f</mi></msub><msub><mi>m</mi><mi>f</mi></msub><mi mathvariant="normal">∣</mi><msub><mi>d</mi><mi>q</mi></msub><mi mathvariant="normal">∣</mi><msub><mi>F</mi><mi>i</mi></msub><msub><mi>m</mi><mi>i</mi></msub><mo stretchy="false">⟩</mo><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mo>=</mo><mo stretchy="false">(</mo><mn>2</mn><msub><mi>F</mi><mi>f</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo><msup><mrow><mo fence="true">{</mo><mtable rowspacing="0.16em" columnalign="center center center" columnspacing="1em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>J</mi></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>I</mi></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>J</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mn>1</mn></mstyle></mtd></mtr></mtable><mo fence="true">}</mo></mrow><mn>2</mn></msup><mi mathvariant="normal">∣</mi><msub><mi>D</mi><mi>J</mi></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>再对同一个 <i>J</i> 内所有允许的 <i>F</i><sub>f</sub> 求和。6-j 符号的正交关系给出</p>
<div class="eq long"><math display="block" title="\sum_{F_f}(2F_f+1)\begin{Bmatrix}J&amp;F_f&amp;I\\ F_i&amp;J_i&amp;1\end{Bmatrix}^{2}=\frac{1}{2J_i+1}."><mrow><munder><mo>∑</mo><msub><mi>F</mi><mi>f</mi></msub></munder><mo stretchy="false">(</mo><mn>2</mn><msub><mi>F</mi><mi>f</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo><msup><mrow><mo fence="true">{</mo><mtable rowspacing="0.16em" columnalign="center center center" columnspacing="1em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>J</mi></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>I</mi></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>J</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mn>1</mn></mstyle></mtd></mtr></mtable><mo fence="true">}</mo></mrow><mn>2</mn></msup><mo>=</mo><mfrac><mn>1</mn><mrow><mn>2</mn><msub><mi>J</mi><mi>i</mi></msub><mo>+</mo><mn>1</mn></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<p>在弱场下忽略同一电子跃迁内的超精细和塞曼频差，便可把 ω³ 提到求和号外。将结果代入式 (4)，得到整条电子跃迁的速率。</p>
<div class="eq wiki-numbered" id="wikiEq7"><math display="block" title="A_J=\frac{\omega_J^3}{3\pi\varepsilon_0\hbar c^3}\frac{|D_J|^2}{2J_i+1},\qquad J_i=1."><mrow><msub><mi>A</mi><mi>J</mi></msub><mo>=</mo><mfrac><msubsup><mi>ω</mi><mi>J</mi><mn>3</mn></msubsup><mrow><mn>3</mn><mi>π</mi><msub><mi>ε</mi><mn>0</mn></msub><mi mathvariant="normal">ℏ</mi><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac><mfrac><mrow><mi mathvariant="normal">∣</mi><msub><mi>D</mi><mi>J</mi></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow><mrow><mn>2</mn><msub><mi>J</mi><mi>i</mi></msub><mo>+</mo><mn>1</mn></mrow></mfrac><mo separator="true">,</mo><mspace width="2em"/><msub><mi>J</mi><mi>i</mi></msub><mo>=</mo><mn>1.</mn></mrow></math><a class="wiki-eqno" href="#wikiEq7" aria-label="公式 7">(7)</a></div>
<h4>同一条电子分支内，原子如何分配？</h4>
<p>用固定 <i>F</i><sub>f</sub> 的强度除以合计强度，就得到已知末态为 ³P<sub>J</sub> 时的条件概率。若进一步指定 <i>m</i><sub>f</sub>，则保留式 (6) 中相应的 3-j 权重。</p>
<div class="eq long"><math display="block" title="w(F_f\mid J,F_i)=(2J_i+1)(2F_f+1)\begin{Bmatrix}J&amp;F_f&amp;I\\ F_i&amp;J_i&amp;1\end{Bmatrix}^{2}."><mrow><mi>w</mi><mo stretchy="false">(</mo><msub><mi>F</mi><mi>f</mi></msub><mo>∣</mo><mi>J</mi><mo separator="true">,</mo><msub><mi>F</mi><mi>i</mi></msub><mo stretchy="false">)</mo><mo>=</mo><mo stretchy="false">(</mo><mn>2</mn><msub><mi>J</mi><mi>i</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo><mo stretchy="false">(</mo><mn>2</mn><msub><mi>F</mi><mi>f</mi></msub><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo><msup><mrow><mo fence="true">{</mo><mtable rowspacing="0.16em" columnalign="center center center" columnspacing="1em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>J</mi></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>f</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mi>I</mi></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>F</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><msub><mi>J</mi><mi>i</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="false"><mn>1</mn></mstyle></mtd></mtr></mtable><mo fence="true">}</mo></mrow><mn>2</mn></msup><mi mathvariant="normal">.</mi></mrow></math></div>
${hyperfineDiagram()}
<p>例如从 ³D₁ 的 <i>F</i> = 3/2 出发，首跳进入 ³P₂、<i>F</i> = 5/2 的总概率约为 0.99% × 90% ≈ 0.89%。其中 0.99% 来自电子分支，90% 来自超精细角动量权重。</p>
<details><summary>再细分到磁子态，³P₀ 的两个分量各占多少？</summary>
<p>取 ³D₁ 的 <i>F</i><sub>i</sub> = 3/2、<i>m</i><sub>i</sub> = +1/2。已知原子到达 ³P₀，则 <i>F</i><sub>f</sub> = 1/2。按式 (6)，两种允许组合的 3-j 符号平方分别为 1/6 和 1/12，总和为 1/4。除以总和得到线内概率。</p>
<table class="wiki-table"><thead><tr><th>末态 <i>m</i><sub>f</sub></th><th>偶极分量 <i>q</i></th><th>线内概率</th><th>占全部首跳</th></tr></thead>
<tbody><tr><td>+1/2</td><td>0</td><td>2/3</td><td>约 42.5%</td></tr>
<tr><td>−1/2</td><td>−1</td><td>1/3</td><td>约 21.3%</td></tr></tbody></table>
<p>最后一列把线内概率乘以 β₀ ≈ 63.8%。改变初态磁子态会改变这两行的分配。</p></details>
</section>
</section>

<section class="wiki-chapter" id="wikiApplication">
<h2>四、¹⁷¹Yb 计算与实验</h2>
<section class="wiki-module" id="wikiYb">
<h3>7. 三条通道的数值计算</h3>
<h4>用三个理论矩阵元正算</h4>
<p>用数据库中 ³D₁ 与各 ³P<sub>J</sub> 的能级差求波长。若能级以波数 cm⁻¹ 给出，则真空波长 λ（nm）等于 10⁷ 除以波数差。用 ω<sub>J</sub> = 2π<i>c</i>/λ<sub>J</sub> 时把波长换成米，约化矩阵元换成 C·m。由式 (7) 得</p>
<div class="eq long"><math display="block" title="A_J=\frac{\omega_J^3 |D_J|^2}{9\pi\varepsilon_0\hbar c^3},\qquad \tau_D=\frac{1}{A_0+A_1+A_2}."><mrow><msub><mi>A</mi><mi>J</mi></msub><mo>=</mo><mfrac><mrow><msubsup><mi>ω</mi><mi>J</mi><mn>3</mn></msubsup><mi mathvariant="normal">∣</mi><msub><mi>D</mi><mi>J</mi></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow><mrow><mn>9</mn><mi>π</mi><msub><mi>ε</mi><mn>0</mn></msub><mi mathvariant="normal">ℏ</mi><msup><mi>c</mi><mn>3</mn></msup></mrow></mfrac><mo separator="true">,</mo><mspace width="2em"/><msub><mi>τ</mi><mi>D</mi></msub><mo>=</mo><mfrac><mn>1</mn><mrow><msub><mi>A</mi><mn>0</mn></msub><mo>+</mo><msub><mi>A</mi><mn>1</mn></msub><mo>+</mo><msub><mi>A</mi><mn>2</mn></msub></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<p>三支有相同的初态简并度，计算分支比时公共因子约去。因此，即使只知道矩阵元的相对大小，也能算出三条分支的比例。</p>
<div class="eq long"><math display="block" title="\beta_J=\frac{\omega_J^3|D_J|^2}{\displaystyle\sum_{K=0}^{2}\omega_K^3|D_K|^2}."><mrow><msub><mi>β</mi><mi>J</mi></msub><mo>=</mo><mfrac><mrow><msubsup><mi>ω</mi><mi>J</mi><mn>3</mn></msubsup><mi mathvariant="normal">∣</mi><msub><mi>D</mi><mi>J</mi></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mrow><mstyle scriptlevel="0" displaystyle="true"><munderover><mo>∑</mo><mrow><mi>K</mi><mo>=</mo><mn>0</mn></mrow><mn>2</mn></munderover><msubsup><mi>ω</mi><mi>K</mi><mn>3</mn></msubsup><mi mathvariant="normal">∣</mi><msub><mi>D</mi><mi>K</mi></msub><msup><mi mathvariant="normal">∣</mi><mn>2</mn></msup></mstyle></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<table class="wiki-table wiki-rates"><caption>Porsev 等在表 I 中给出的电子约化矩阵元与本页正算结果。括号表示末位不确定度，计算使用中心值。<sup><a href="#wikiRef2">[2]</a></sup></caption>
<thead><tr><th>末态</th><th>λ<br>nm</th><th>|D<sub>J</sub>|<br>ea₀</th><th>A<sub>J</sub><br>10⁶ s⁻¹</th><th>β<sub>J</sub></th></tr></thead>
<tbody id="wikiPrediction"></tbody></table>
<p>三支相加得 Γ ≈ <strong id="wikiPredictedTotal"></strong>，对应 τ<sub>D</sub> ≈ <strong id="wikiPredictedLife"></strong>。³P₂ 分支最弱，其矩阵元小、波长长，|<i>D</i>|² 和 ω³ 两个因子都使速率降低。</p>
<h4>用推荐寿命反推绝对速率</h4>
<p>改用<a href="#wikiLifetimeMeaning">开头的汇编寿命与理论分支</a>，取 Γ = 1/τ<sub>D</sub> ≈ <strong id="wikiRateTotal"></strong>。按 <i>A</i><sub>J</sub> = β<sub>J</sub>/τ<sub>D</sub> 逐支换算。以下保留原表的舍入值，三个 β 之和为 0.9999。</p>
<table class="wiki-table"><caption>由汇编值反推的单通道速率估计，未传播输入不确定度。<sup><a href="#wikiRef1">[1]</a></sup></caption>
<thead><tr><th>末态</th><th>理论分支比</th><th>反推 A<sub>J</sub>（s⁻¹）</th></tr></thead><tbody id="wikiInferred"></tbody></table>
<p class="insight">为什么两种算法得到的寿命不同？正算使用原子结构理论给出的绝对矩阵元，反推则用测量汇编确定总速率。若所有矩阵元同时放大为原来的 <i>r</i> 倍，各速率都变为 <i>r</i>² 倍，寿命缩短为原来的 1/<i>r</i>²，分支比却保持不变。</p>
<h4>核对 1389 nm 的单位与角动量因子</h4>
<p>图 1 的三条箭头各有自己的 Einstein <i>A</i>。以 ³D₁ → ³P₀ 为例。数据库的 T5 汇编记录给出真空波长约 <span id="wikiRateWavelength"></span> nm、电子 <i>J</i> 约化偶极矩阵元约 <span id="wikiRateDipole"></span> <i>ea</i><sub>0</sub>。用 ω = 2π<i>c</i>/λ 换算，并将矩阵元乘 <i>ea</i><sub>0</sub> ≈ 8.48 × 10⁻³⁰ C·m。<sup><a href="#wikiRef1">[1]</a></sup></p>
<p>这里使用的是约化矩阵元。按<a href="#wikiEq6">式 (6)</a> 的角动量约定，对末态磁子态和球分量求和，电子 <i>J</i> 模型中出现 1/(2<i>J</i><sub>i</sub>+1)。³D₁ 的 <i>J</i><sub>i</sub> = 1，所以除以 3。代入<a href="#wikiEq7">式 (7)</a>，本支速率 <i>A</i><sub>³P₀</sub> ≈ <strong id="wikiRatePartial"></strong>。</p>
<p>除以汇编总速率得到约 <strong id="wikiRateBranch"></strong>。T5 矩阵元的汇编过程已用到寿命和理论分支，因而这个结果只能核对换算。它和前面正算用的 Porsev 矩阵元来源不同。</p>
</section>
<section class="wiki-module" id="wikiExperiment">
<h3>8. 级联荧光与分支测量</h3>
<h4 id="wikiMeasureLifetime">从 556 nm 光子到 ³D₁ 寿命</h4>
<p>先把原子准备在 ³P₀，用 1389 nm 短脉冲激发到 ³D₁。只观察经过 ³P₁ 的那条路径。探测器记录 ³P₁ → ¹S₀ 发出的 556 nm 光子，每个到达时间都包含原子在两级上的等待时间。<sup><a href="#wikiRef6">[6]</a></sup></p>
${cascadeDiagram(example.lifetime.value, example.pLifetime)}
<p>令 <i>N</i><sub>D</sub>、<i>N</i><sub>P</sub> 分别表示 ³D₁ 和 ³P₁ 布居，Γ<sub>D,P</sub> = 1/τ<sub>D,P</sub>。理想短脉冲后 <i>N</i><sub>D</sub>(0) = <i>N</i>₀，<i>N</i><sub>P</sub>(0) = 0。每秒从 D 流入 P 的原子数为 β₁Γ<sub>D</sub><i>N</i><sub>D</sub>。</p>
<div class="eq long"><math display="block" title="\begin{aligned}\dot N_D&amp;=-\Gamma_D N_D,\\ \dot N_P&amp;=\beta_1\Gamma_D N_D-\Gamma_P N_P.\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mover accent="true"><mi>N</mi><mo>˙</mo></mover><mi>D</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><msub><mi>N</mi><mi>D</mi></msub><mo separator="true">,</mo></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><msub><mover accent="true"><mi>N</mi><mo>˙</mo></mover><mi>P</mi></msub></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><msub><mi>β</mi><mn>1</mn></msub><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><msub><mi>N</mi><mi>D</mi></msub><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>P</mi></msub><msub><mi>N</mi><mi>P</mi></msub><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>第一式给出 <i>N</i><sub>D</sub> = <i>N</i>₀ exp(−Γ<sub>D</sub><i>t</i>)。代入第二式，乘积分因子 exp(Γ<sub>P</sub><i>t</i>)，左侧变成乘积的导数。对时间积分得到</p>
<div class="eq long"><math display="block" title="\begin{aligned}N_P(t)&amp;=N_0\beta_1\Gamma_D e^{-\Gamma_P t}\!\int_0^t\!e^{-(\Gamma_D-\Gamma_P)u}\,du\\&amp;=\frac{N_0\beta_1\Gamma_D}{\Gamma_D-\Gamma_P}\left(e^{-\Gamma_P t}-e^{-\Gamma_D t}\right).\end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><msub><mi>N</mi><mi>P</mi></msub><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><msub><mi>N</mi><mn>0</mn></msub><msub><mi>β</mi><mn>1</mn></msub><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>P</mi></msub><mi>t</mi></mrow></msup><mtext> ⁣</mtext><msubsup><mo>∫</mo><mn>0</mn><mi>t</mi></msubsup><mtext> ⁣</mtext><msup><mi>e</mi><mrow><mo>−</mo><mo stretchy="false">(</mo><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>P</mi></msub><mo stretchy="false">)</mo><mi>u</mi></mrow></msup><mtext> </mtext><mi>d</mi><mi>u</mi></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mfrac><mrow><msub><mi>N</mi><mn>0</mn></msub><msub><mi>β</mi><mn>1</mn></msub><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub></mrow><mrow><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>P</mi></msub></mrow></mfrac><mrow><mo fence="true">(</mo><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>P</mi></msub><mi>t</mi></mrow></msup><mo>−</mo><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><mi>t</mi></mrow></msup><mo fence="true">)</mo></mrow><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>将布居乘以 556 nm 的部分辐射率和探测效率，再加上背景 <i>B</i>。把所有与时间无关的系数合并成 <i>C</i>，得到可用于拟合的计数率。</p>
<div class="eq long"><math display="block" title="I(t)=C\left(e^{-t/\tau_P}-e^{-t/\tau_D}\right)+B."><mrow><mi>I</mi><mo stretchy="false">(</mo><mi>t</mi><mo stretchy="false">)</mo><mo>=</mo><mi>C</mi><mrow><mo fence="true">(</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>t</mi><mi mathvariant="normal">/</mi><msub><mi>τ</mi><mi>P</mi></msub></mrow></msup><mo>−</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>t</mi><mi mathvariant="normal">/</mi><msub><mi>τ</mi><mi>D</mi></msub></mrow></msup><mo fence="true">)</mo></mrow><mo>+</mo><mi>B</mi><mi mathvariant="normal">.</mi></mrow></math></div>
<p>初期 ³P₁ 的流入大于流出，荧光增强。两者相等时达到峰值，之后荧光衰减。令导数为零，解得峰值时刻</p>
<div class="eq long"><math display="block" title="t_{\rm peak}=\frac{\ln(\Gamma_D/\Gamma_P)}{\Gamma_D-\Gamma_P}."><mrow><msub><mi>t</mi><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">k</mi></mrow></msub><mo>=</mo><mfrac><mrow><mi>ln</mi><mo>⁡</mo><mo stretchy="false">(</mo><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><mi mathvariant="normal">/</mi><msub><mi mathvariant="normal">Γ</mi><mi>P</mi></msub><mo stretchy="false">)</mo></mrow><mrow><msub><mi mathvariant="normal">Γ</mi><mi>D</mi></msub><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>P</mi></msub></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<p>Beloy 等用级联荧光测得 ³D₁ 寿命为 (329.3 ± 7.1) ns，与汇编推荐值在不确定度范围内相符。实际拟合需考虑脉冲宽度、时间零点和背景。若让 <i>C</i> 自由变化，β₁ 与原子数、收集效率都包含在 <i>C</i> 中，仅凭曲线形状无法把它们分开。<sup><a href="#wikiRef6">[6]</a></sup></p>
<h4 id="wikiMeasureBranches">怎样单独测量分支比？</h4>
<p>分光荧光计数或态选择探测都可区分末态。若每个首跳末态 <i>f</i> 对应可识别的计数 <i>C</i><sub>f</sub>，扣除背景 <i>B</i><sub>f</sub>，并用总探测效率 η<sub>f</sub> 校正后归一化。</p>
<p>在互斥且完备的通道中，预期净计数为 <i>N</i>₀ β<sub>if</sub> η<sub>f</sub>。除以效率后对所有通道求和，就能消去未知的制备原子数 <i>N</i>₀。</p>
<div class="eq wiki-numbered" id="wikiEq9"><math display="block" title="\widehat{\beta}_{if}=\frac{(C_f-B_f)/\eta_f}{\sum_g(C_g-B_g)/\eta_g}."><mrow><msub><mover accent="true"><mi>β</mi><mo stretchy="true">^</mo></mover><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo>=</mo><mfrac><mrow><mo stretchy="false">(</mo><msub><mi>C</mi><mi>f</mi></msub><mo>−</mo><msub><mi>B</mi><mi>f</mi></msub><mo stretchy="false">)</mo><mi mathvariant="normal">/</mi><msub><mi>η</mi><mi>f</mi></msub></mrow><mrow><munder><mo>∑</mo><mi>g</mi></munder><mo stretchy="false">(</mo><msub><mi>C</mi><mi>g</mi></msub><mo>−</mo><msub><mi>B</mi><mi>g</mi></msub><mo stretchy="false">)</mo><mi mathvariant="normal">/</mi><msub><mi>η</mi><mi>g</mi></msub></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq9" aria-label="公式 8">(8)</a></div>
<p>探测效率可以含收集立体角、偏振透过率和光电转换效率。暗态、光泵浦和级联会改变可见计数。Senoo 等通过态选择读出和有／无重泵测量估计分支，比较时须保留漏检与级联的影响。<sup><a href="#wikiRef5">[5]</a></sup></p>
<p>若漏掉一支，分母只包含已观测到的事件，得到的是以这些可见通道为条件的概率。若只读出最终的 ¹S₀，还需区分哪些原子曾经经过 ³P₁。</p>
<details><summary>在 556 nm 通道内再区分核自旋</summary>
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
<figcaption><b>图 7.</b> 给定发出 556 nm 光子时的核自旋分支。忽略塞曼频差并对所有发射方向求和。</figcaption>
</figure>
</details>
<details><summary>强允许跃迁和亚稳态</summary>
<p>¹P₁ → ¹S₀ 是强允许跃迁。计算 ¹P₁ 总寿命时还需加上弱泄漏通道。¹⁷¹Yb 的 ³P₀ 可经超精细相互作用混入 <i>J</i> = 1 成分，从而发生 ³P₀ → ¹S₀ 辐射。<sup><a href="#wikiRef1">[1]</a></sup></p>
</details>
<h4 id="wikiCompare">理论和实验应比较哪些量？</h4>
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
<section class="wiki-chapter" id="wikiFurther">
<h2>拓展阅读</h2>
<section class="wiki-module" id="wikiLinewidth">
<h3>从寿命到自然线宽</h3>
<p>在下态稳定、没有额外退相干的孤立谱线上，激发态布居按 e<sup>−Γ<sub>i</sub><i>t</i></sup> 衰减，而振幅按 e<sup>−Γ<sub>i</sub><i>t</i>/2</sup> 衰减。光学相干由上下态振幅的乘积决定，因此也以 Γ<sub>i</sub>/2 衰减。</p>
<p>对这个指数衰减的光学振荡做傅里叶变换，谱线呈洛伦兹线型。以角频率 ω 为横轴，两个半高点分别位于中心频率 ω<sub>0</sub> 的两侧，距中心均为 Γ<sub>i</sub>/2。全宽为 Γ<sub>i</sub>，再用 ω = 2πν 换算成 Hz。</p>
<div class="eq"><math display="block" title="\Delta\nu_{\mathrm{FWHM}}=\frac{\Gamma_i}{2\pi}=\frac{1}{2\pi\tau_i}."><mrow><mi mathvariant="normal">Δ</mi><msub><mi>ν</mi><mrow><mi mathvariant="normal">F</mi><mi mathvariant="normal">W</mi><mi mathvariant="normal">H</mi><mi mathvariant="normal">M</mi></mrow></msub><mo>=</mo><mfrac><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mrow><mn>2</mn><mi>π</mi></mrow></mfrac><mo>=</mo><mfrac><mn>1</mn><mrow><mn>2</mn><mi>π</mi><msub><mi>τ</mi><mi>i</mi></msub></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></math></div>
<details><summary>洛伦兹线型和半高点</summary>
<div class="eq"><math display="block" title="\begin{aligned} I(\omega)&amp;\propto \left|\int_0^\infty e^{-\Gamma_i t/2}e^{i(\omega-\omega_0)t}\,dt\right|^2\\ &amp;=\frac{1}{(\omega-\omega_0)^2+(\Gamma_i/2)^2}. \end{aligned}"><mtable rowspacing="0.25em" columnalign="right left" columnspacing="0em"><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mi>I</mi><mo stretchy="false">(</mo><mi>ω</mi><mo stretchy="false">)</mo></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>∝</mo><msup><mrow><mo fence="true">∣</mo><msubsup><mo>∫</mo><mn>0</mn><mi mathvariant="normal">∞</mi></msubsup><msup><mi>e</mi><mrow><mo>−</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi>t</mi><mi mathvariant="normal">/</mi><mn>2</mn></mrow></msup><msup><mi>e</mi><mrow><mi>i</mi><mo stretchy="false">(</mo><mi>ω</mi><mo>−</mo><msub><mi>ω</mi><mn>0</mn></msub><mo stretchy="false">)</mo><mi>t</mi></mrow></msup><mtext> </mtext><mi>d</mi><mi>t</mi><mo fence="true">∣</mo></mrow><mn>2</mn></msup></mrow></mstyle></mtd></mtr><mtr><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow></mrow></mstyle></mtd><mtd><mstyle scriptlevel="0" displaystyle="true"><mrow><mrow></mrow><mo>=</mo><mfrac><mn>1</mn><mrow><mo stretchy="false">(</mo><mi>ω</mi><mo>−</mo><msub><mi>ω</mi><mn>0</mn></msub><msup><mo stretchy="false">)</mo><mn>2</mn></msup><mo>+</mo><mo stretchy="false">(</mo><msub><mi mathvariant="normal">Γ</mi><mi>i</mi></msub><mi mathvariant="normal">/</mi><mn>2</mn><msup><mo stretchy="false">)</mo><mn>2</mn></msup></mrow></mfrac><mi mathvariant="normal">.</mi></mrow></mstyle></mtd></mtr></mtable></math></div>
<p>在 ω = ω<sub>0</sub> 处，分母为 (Γ<sub>i</sub>/2)²。强度降到一半时，分母翻倍，所以 |ω − ω<sub>0</sub>| = Γ<sub>i</sub>/2。图 3 的初始双通道算例给出 Δν ≈ 477.5 kHz。</p>
</details>
</section>
<section class="wiki-module" id="wikiRydberg">
<h3 id="wikiRydbergPicture">里德堡态的寿命与分支比</h3>
<p>把 1,000 个 Yb 原子制备到同一个 75S 里德堡态，关掉激光。每个原子第一次离开 75S 时，记下等待时间和去向。<strong>寿命</strong>是这些等待时间的平均值，<strong>分支比</strong>是首次跃迁走各条通道的概率。</p>
<p>黑体辐射可使原子转移到邻近里德堡态，自发辐射可使它落到低能级。两种跃迁都会结束计时。</p>

${rydbergPicture}

<p>经过一个寿命（约 176 μs），图 8 中约有 1/e 的原子从未离开 75S。图 9 只统计<strong>已经离开的原子</strong>。拖动滑块，等待越久，离开的原子越多，两个去向的概率仍约为 61% 和 39%。即使原子后来又跳回 75S，也只记第一次跃迁。</p>

<h4>怎样区分第一次和第二次跃迁？</h4>
<p>从制备到 75S 开始，按同一个原子改变能级的先后顺序来数。第一次离开 75S 是首跳，从首跳到达的能级再跳一次就是第二次跃迁。</p>
${rydbergJumpSequence}
<p>两条路径都在第 1 跳结束 75S 的计时。直接跃迁的首跳去向是 ³P₀，级联路径的首跳去向是 6s7p ³P₁，两者都归入图 9 的低能级分支。若在级联结束后读出，两个原子都计入 ³P₀ 的布居。</p>

<details>
<summary>75S 模型采用了哪些近似？</summary>
<p>Wu 等从 6s75s ³S₁（<i>F</i> = 3/2）出发，用 ¹⁷⁴Yb 电子矩阵元近似 ¹⁷¹Yb，省略了部分中间能级与双激发态混合。图中数量按期望值取整。<sup><a href="#wikiRef11">[11]</a></sup></p>
</details>
<details>
<summary>首跳分支比与级联后的末态比例有什么区别？</summary>
<p id="wikiRydbergCascade">同一个 75S 模型中，Wu 等的模型估计最终到达 ³P₀ 的比例约为 5.1%：其中约 2.5 个百分点来自直接跃迁，约 2.6 个百分点来自经 S/D 等所有中间级的级联合计。这是模型估计，不是测量值；绿色三跳只是其中一条代表性级联，不能把约 2.6 个百分点全部归给绿色路线。<sup><a href="#wikiRef11">[11]</a></sup></p>
<p>如果最后只读出 ³P₀ 的布居，直接到达和经级联到达都会贡献信号。区分这两条路径需要额外的信息，例如分辨发射光子的时间和频率，或在不同等待时间选择性读出中间态。</p>
</details>
<details>
<summary>¹⁷¹Yb 的 65S 和 59S 实验分别测到了什么？</summary>
<p id="wikiRydbergReadout"><strong>65S 的回收信号。</strong> Muniz 等在 518 G 磁场下制备 65 ³S₁（<i>F</i> = 3/2，<i>m</i><sub>F</sub> = −3/2），保持 460 nm 光镊开启，扫描激发与反激发 π 脉冲的间隔。返回布居的拟合寿命为 (65 ± 3) μs。回到初态的原子也会贡献回收信号。要推断首次离开寿命，需要评估回流、光阱损失和读出效率。本站 <a href="#lifetime-yb171-6s65s-3s1-triplet-connected">65S 条目</a>的完整首跳分支仍待核实。<sup><a href="#wikiRef4">[4]</a></sup></p>
<p><strong>59S 的末态布居。</strong> Ma 等制备 6s59s ³S₁（<i>F</i> = 3/2，<i>m</i><sub>F</sub> = 3/2），等待 400 μs 后，约 10% 的初始布居在 ³P₀、25% 在 ¹S₀、35% 在 ³P₂，另约 30% 去向未确定。对 ³P₂ 再泵浦后，³P₀ 的比例变为 19%。这些比例取决于读出时刻和再泵浦方案。<sup><a href="#wikiRef12">[12]</a></sup></p>
</details>
<details>
<summary>自然辐射寿命如何随主量子数变化？</summary>
<p>自由空间零温下，所有向下自发跃迁速率之和为 Γ<sub>rad</sub>，自然辐射寿命为 1/Γ<sub>rad</sub>。在单通道近似下，有效主量子数 ν = <i>n</i> − δ。相邻里德堡态的典型间隔按 ν<sup>−3</sup> 缩小，偶极矩阵元的尺度可按 ν² 增长。代入<a href="#wikiEq4">式 (4)</a>，单条相邻跃迁的速率可按 ν<sup>−5</sup> 下降。</p>
<p>近圆态以相邻跃迁为主，寿命可按 ν⁵ 增长。低角动量态还可以通过较高频率的跃迁到达低能级，辐射寿命常呈 ν³ 标度。对 ¹⁷¹Yb，少量低激发组态的混合也可能开辟新通道。计算时要明确超精细分支、磁子态、磁场和离子阈值，并逐态核对矩阵元。<sup><a href="#wikiRef3">[3]</a></sup></p>
</details>
</section>
<section class="wiki-module" id="wikiThermal">
<h3>黑体辐射与有限温度寿命</h3>
<p>相邻里德堡能级间隔很小，室温下的热光子就能让原子在它们之间转移。自然辐射寿命只计向下的自发发射。求给定温度下的首次离开寿命，还要加上向上吸收和向下受激发射的速率。<sup><a href="#wikiRef9">[9]</a></sup></p>
<details>
<summary>按每条跃迁的频率计算热辐射贡献</summary>
<p>环境辐射温度为 <i>T</i> 时，角频率 ω 的每个黑体模式平均含有 n̄ = [exp(ℏω/<i>k</i><sub>B</sub><i>T</i>) − 1]<sup>−1</sup> 个光子。在各向同性的自由空间中，初态 <i>i</i> 和末态 <i>f</i> 都指定到磁子态。只计束缚态间的辐射跃迁时，</p>
<div class="eq wiki-numbered" id="wikiEq8"><math display="block" title="\tau_{\rm out}^{-1}=\sum_{E_f&lt;E_i} A_{if}(1+\bar n_{if})+\sum_{E_f>E_i} A_{fi}\bar n_{if}."><mrow><msubsup><mi>τ</mi><mrow><mi mathvariant="normal">o</mi><mi mathvariant="normal">u</mi><mi mathvariant="normal">t</mi></mrow><mrow><mo>−</mo><mn>1</mn></mrow></msubsup><mo>=</mo><munder><mo>∑</mo><mrow><msub><mi>E</mi><mi>f</mi></msub><mo>&lt;</mo><msub><mi>E</mi><mi>i</mi></msub></mrow></munder><msub><mi>A</mi><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo stretchy="false">(</mo><mn>1</mn><mo>+</mo><msub><mover accent="true"><mi>n</mi><mo>ˉ</mo></mover><mrow><mi>i</mi><mi>f</mi></mrow></msub><mo stretchy="false">)</mo><mo>+</mo><munder><mo>∑</mo><mrow><msub><mi>E</mi><mi>f</mi></msub><mo>&gt;</mo><msub><mi>E</mi><mi>i</mi></msub></mrow></munder><msub><mi>A</mi><mrow><mi>f</mi><mi>i</mi></mrow></msub><msub><mover accent="true"><mi>n</mi><mo>ˉ</mo></mover><mrow><mi>i</mi><mi>f</mi></mrow></msub><mi mathvariant="normal">.</mi></mrow></math><a class="wiki-eqno" href="#wikiEq8" aria-label="公式 9">(9)</a></div>
<p>每一项都用本通道的角频率 |<i>E</i><sub>i</sub> − <i>E</i><sub>f</sub>|/ℏ 计算 n̄。向下发射速率 <i>A</i><sub>if</sub>(1 + n̄) 包含自发和受激两项。向上吸收速率 <i>A</i><sub>fi</sub> n̄ 用反向自发发射系数。若按整个简并能级平均，向上吸收项还要乘以上、下能级的简并度之比。</p>
<p>若初态还可直接电离，在式 (9) 右侧加上电离率。按去向分组时，把直接通往该组的速率相加，再除以全部离开速率。若转移后再电离，首跳仍记在原子最先到达的态。<sup><a href="#wikiRef9">[9]</a> <a href="#wikiRef10">[10]</a></sup></p>
</details>
</section>
<section class="wiki-module" id="wikiCompute">
<h3>RydCalc 实现</h3>
<section class="wiki-code" id="wikiCodeStates">
<h4>态与能量</h4>
<p><code>Ytterbium171.get_state</code> 按有效主量子数、轨道量子数、<i>F</i> 和 <i>m</i><sub>F</sub> 选择 MQDT 本征态。对象保存以 Hz 表示的 <i>E</i>/<i>h</i>、离子阈值对应的有效量子数，以及通道系数。若需矩阵元，须保留通道贡献。近基态另有 <code>get_state_nist</code> 入口，按 <i>n,S,L,J,F,m</i><sub>F</sub> 查数据并构造态。<a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/alkaline_hyperfine.py#L762-L907">构造函数源码</a></p>
</section>
<section class="wiki-code" id="wikiCodeRates">
<h4>矩阵元和单通道速率</h4>
<table class="wiki-table">
<thead><tr><th>公式中的量</th><th>RydCalc 实现</th></tr></thead>
<tbody>
<tr><td>偶极矩阵元</td><td><code>get_multipole_me(k=1)</code> 对通道对相干求和，用 3-j、6-j 及径向积分得到以 <i>ea</i><sub>0</sub> 为单位的矩阵元。</td></tr>
<tr><td>角频率与热因子</td><td><code>partial_decay()</code> 将能量差乘 2π，取正号时乘 1+n̄，取负号时乘 n̄。速率用 |ω|³。</td></tr>
<tr><td>环境和单位</td><td><code>env.ldos(|ω|/(2π), q)</code> 修正态密度。单位换算因子含 (<i>ea</i><sub>0</sub>)²，返回 s⁻¹。</td></tr>
</tbody></table>
<p>矩阵元代码只对外层电子作用，并跳过带 <code>no_me</code> 的通道。由此应单独核查低激发态的绝对跃迁强度，尤其是依赖态混合的弱通道。<a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/hydrogen.py#L506-L590">矩阵元源码</a> · <a href="https://github.com/ThompsonLabPrinceton/rydcalc/blob/d17b981af24b0ef7132819d53504bc84c42f95b2/rydcalc/hydrogen.py#L632-L680">单通道源码</a></p>
</section>
<section class="wiki-code" id="wikiCodeTotal">
<h4>末态枚举与总率</h4>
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
</section>
<section class="wiki-chapter" id="wikiReferences">
<h2>参考文献</h2>
<ol class="wiki-references">
<li id="wikiRef1">Kroeze、Kristensen 与 Pucher，<i>¹⁷¹Yb Reference Data</i>，§5.2–5.3、表 10、12。<a href="https://arxiv.org/abs/2509.04416v2">arXiv:2509.04416v2</a></li>
<li id="wikiRef2">Porsev、Rakhlina 与 Kozlov，<i>Electric-dipole amplitudes, lifetimes, and polarizabilities of the low-lying levels of atomic ytterbium</i>，式 (2)–(3)、表 I。<a href="https://arxiv.org/abs/physics/9903004">Phys. Rev. A 60, 2781 (1999)</a></li>
<li id="wikiRef3">Peper 等，<i>Spectroscopy and Modeling of ¹⁷¹Yb Rydberg States for High-Fidelity Two-Qubit Gates</i>。<a href="https://arxiv.org/abs/2406.01482">Phys. Rev. X 15, 011009 (2025)</a></li>
<li id="wikiRef4">Muniz 等，<i>High-Fidelity Universal Gates in the ¹⁷¹Yb Ground-State Nuclear-Spin Qubit</i>，附录 D、图 7(a)。<a href="https://arxiv.org/abs/2411.11708">PRX Quantum 6, 020334 (2025)</a></li>
<li id="wikiRef5">Senoo 等，<i>High-fidelity entanglement and coherent multi-qubit mapping in an atom array</i>，Methods 和 Extended Data 图 5。<a href="https://doi.org/10.1038/s41567-026-03258-8">Nature Physics (2026)</a></li>
<li id="wikiRef6">Beloy 等，<i>Determination of the 5d6s ³D₁ state lifetime and blackbody-radiation clock shift in Yb</i>。<a href="https://doi.org/10.1103/PhysRevA.86.051404">Phys. Rev. A 86, 051404(R) (2012)</a></li>
<li id="wikiRef7">Richard Fitzpatrick，<i>Quantum Mechanics</i>。氢原子 2P → 1S 的算例用跃迁速率的倒数表示平均寿命。<a href="https://farside.ph.utexas.edu/teaching/qmech/Quantum/node122.html">教材原文，式 (1159)</a></li>
<li id="wikiRef8">美国国家标准与技术研究院（NIST），<i>Atomic Spectroscopy</i>，第 18 节 Atomic Lifetimes。<a href="https://physics.nist.gov/Pubs/AtSpec/node18.html#eq27">辐射寿命，式 (27)</a> · <a href="https://physics.nist.gov/Pubs/AtSpec/node18.html#eq28">分支比，式 (28)</a></li>
<li id="wikiRef9">Beterov 等，碱金属里德堡态自然辐射和黑体诱导的离开率，式 (2)–(6)。本文引用速率关系。<a href="https://arxiv.org/abs/0810.0339v4">Phys. Rev. A 79, 052504 (2009)</a></li>
<li id="wikiRef10">Beterov 等，<i>Ionization of Rydberg atoms by blackbody radiation</i>，直接电离与布居转移后的电离。<a href="https://arxiv.org/abs/0807.2535">New J. Phys. 11, 013052 (2009)</a></li>
<li id="wikiRef11">Wu 等，<i>Erasure conversion for fault-tolerant quantum computing in alkaline earth Rydberg atom arrays</i>，Yb 75S 的近似衰变模型。出版版补充材料：Supplementary Note 2 pp. 1–3；Supplementary Fig. 1 p. 2。<a href="https://doi.org/10.1038/s41467-022-32094-6">DOI 10.1038/s41467-022-32094-6</a>（Nature Communications 13, 4657 (2022)）</li>
<li id="wikiRef12">Ma 等，<i>High-fidelity gates and mid-circuit erasure conversion in an atomic qubit</i>，图 4b，59S 衰变后的末态布居与再泵浦。<a href="https://doi.org/10.1038/s41586-023-06438-1">Nature (2023)</a> · <a href="https://arxiv.org/abs/2305.05493v1">预印本</a></li>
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
  const {lifetime, lines, predicted, total} = example;
  initFirstJump(root, example);
  initRydbergPicture(root);
  const select = id => root.querySelector('#wiki' + id);
  const million = rate => `${(rate/1e6).toFixed(2)} × 10⁶`;
  const addRow = (id, label, ...values) => {
    const row = select(id).insertRow();
    const heading = root.ownerDocument.createElement('th');
    heading.scope = 'row';
    heading.textContent = label;
    row.append(heading);
    for (const value of values) row.insertCell().textContent = value;
  };

  select('D1Lifetime').textContent = `${lifetime.value} ± ${lifetime.uncertainty} ${lifetime.unit}`;
  for (const {branch, wavelength, dipole, uncertainty, rate, inferred} of lines) {
    const beta = formatDecayBranch(branch);
    addRow('D1Branches', branch.label, beta, `约 ${Math.round(1000 * branch.value)} 个`);
    addRow('Prediction', branch.label, wavelength.toFixed(1),
      `${dipole.toFixed(2)}(${Math.round(uncertainty*100)})`,
      (rate / 1e6).toPrecision(3), Number((rate / predicted * 100).toPrecision(3)) + '%');
    addRow('Inferred', branch.label, beta, inferred < 1e5
      ? `${(inferred/1e4).toFixed(2)} × 10⁴` : million(inferred));
  }
  select('PredictedLife').textContent = Math.round(1e9 / predicted) + ' ns';
  select('PredictedTotal').textContent = million(predicted) + ' s⁻¹';
  select('RateTotal').textContent = million(total) + ' s⁻¹';
  // Use the database's J-reduced 1389 nm inputs and the same SI constants as the workbench.
  const wavelength = getQuantity('T5', 'wavelength_vac_nm')?.value;
  const dipole = getQuantity('T5', 'd_num')?.value;
  if (wavelength > 0 && dipole > 0 && lifetime?.value > 0) {
    const partialRate = d1Rate(wavelength, dipole);
    select('RateWavelength').textContent = wavelength.toFixed(2);
    select('RateDipole').textContent = dipole.toFixed(2);
    select('RatePartial').textContent = million(partialRate) + ' s⁻¹';
    select('RateBranch').textContent = `${(100 * partialRate / total).toFixed(1)}%`;
  }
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
