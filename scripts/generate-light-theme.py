#!/usr/bin/env python3
"""Generate src/styles/docs-theme.css: a light (Read the Docs style) override of the dark theme.

Every colour-bearing declaration in the site stylesheets is re-emitted with the same
selector and media wrapper, its colours mapped to a light palette (OKLab lightness flip;
indigo accents re-hued to the RTD link blue #2980b9). The file is loaded after all
other stylesheets, so the cascade order and specificity of the originals are preserved.

The published energy diagram (original-diagram.css, energy-diagram.js) is hash-protected
and keeps its own palette, so selectors that target it are skipped.

Usage:  python3 -B scripts/generate-light-theme.py          (rewrite)
        python3 -B scripts/generate-light-theme.py --check  (fail if stale)
"""
import re, sys, math
def srgb2lin(c): c/=255; return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def lin2srgb(c): c=max(0,min(1,c)); v=12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055; return round(max(0,min(1,v))*255)
def to_oklab(r,g,b):
    r,g,b=map(srgb2lin,(r,g,b))
    l=0.4122214708*r+0.5363325363*g+0.0514459929*b; m=0.2119034982*r+0.6806995451*g+0.1073969566*b; s=0.0883024619*r+0.2817188376*g+0.6299787005*b
    l,m,s=[math.copysign(abs(x)**(1/3),x) for x in (l,m,s)]
    return 0.2104542553*l+0.7936177850*m-0.0040720468*s, 1.9779984951*l-2.4285922050*m+0.4505937099*s, 0.0259040371*l+0.7827717662*m-0.8086757660*s
def from_oklab(L,a,b):
    l=L+0.3963377774*a+0.2158037573*b; m=L-0.1055613458*a-0.0638541728*b; s=L-0.0894841775*a-1.2914855480*b
    l,m,s=l**3,m**3,s**3
    return lin2srgb(4.0767416621*l-3.3077115913*m+0.2309699292*s), lin2srgb(-1.2684380046*l+2.6097574011*m-0.3413193965*s), lin2srgb(-0.0041960863*l-0.5617093906*m+1.5376321493*s)
PTS=[(0,1.0),(0.2,0.978),(0.3,0.94),(0.42,0.84),(0.6,0.56),(0.8,0.40),(1.0,0.23)]
def curve(L):
    for (x0,y0),(x1,y1) in zip(PTS,PTS[1:]):
        if L<=x1: return y0+(y1-y0)*(L-x0)/(x1-x0)
    return PTS[-1][1]
RTD_H=math.atan2(*reversed(to_oklab(0x29,0x80,0xb9)[1:]))
def flip(r,g,b):
    L,a,bb=to_oklab(r,g,b)
    C=math.hypot(a,bb); h=math.degrees(math.atan2(bb,a))%360
    if C>0.04 and 255<=h<=310:  # indigo interface accent -> RTD link blue
        a,bb=C*math.cos(RTD_H),C*math.sin(RTD_H)
    # Saturated foreground colours (accents, series, status) keep mid lightness for >=4.5:1 on white.
    L2 = max(0.45, min(0.62, 1.15-0.9*L)) if C>0.06 and L>0.45 else curve(L)
    for k in [1,0.9,0.8,0.7,0.6,0.5,0.4,0.3,0.2,0.1,0]:
        l=L2+0.3963377774*a*k+0.2158037573*bb*k; m=L2-0.1055613458*a*k-0.0638541728*bb*k; s=L2-0.0894841775*a*k-1.2914855480*bb*k
        l,m,s=l**3,m**3,s**3
        rgb=(4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.5617093906*m+1.5376321493*s)
        if all(-0.001<=c<=1.001 for c in rgb): return from_oklab(L2,a*k,bb*k)
    return from_oklab(L2,0,0)
# Read the Docs theme colours (sphinx_rtd_theme theme.css, as used by the DIRAC manual).
def _hex(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
RTD_NEUTRALS = [_hex(h) for h in ('#404040', '#808080', '#9b9b9b', '#c9c9c9', '#d6d6d6', '#e1e4e5',
                                   '#e5ebeb', '#edf0f2', '#f3f6f6', '#fcfcfc', '#ffffff')]
RTD_BLUES = [_hex(h) for h in ('#2472a4', '#2980b9', '#3091d1', '#55a5d9', '#6ab0de', '#e7f2fa')]
def snap(r, g, b):
    """Snap greys to the RTD neutrals and blue accents to the RTD blues (nearest OKLab lightness)."""
    L, a, bb = to_oklab(r, g, b)
    C = math.hypot(a, bb); h = math.degrees(math.atan2(bb, a)) % 360
    # Desaturated tints (pale blue-grey UI text and panels) are neutral in the RTD palette.
    if C < 0.06: family = RTD_NEUTRALS
    elif 200 <= h <= 290: family = RTD_BLUES
    else: return r, g, b  # physics colours (π/σ, strength, status) keep their own hue
    return min(family, key=lambda c: abs(to_oklab(*c)[0] - L))
def flip_snap(r, g, b): return snap(*flip(r, g, b))

def hexrep(m):
    h=m.group(1)
    if len(h) in (3,4): h=''.join(c*2 for c in h)
    r,g,b=(int(h[i:i+2],16) for i in (0,2,4)); alpha=h[6:8]
    r,g,b=COLOUR_MAP(r,g,b); return '#%02x%02x%02x%s'%(r,g,b,alpha)
def rgbarep(m):
    fn,args=m.group(1),[x.strip() for x in m.group(2).split(',')]
    if len(args)<3 or not all(re.fullmatch(r'[\d.]+',x) for x in args[:3]): return m.group(0)
    r,g,b=COLOUR_MAP(*(float(x) for x in args[:3]))
    return f"{fn}({r}, {g}, {b}{', '+args[3] if len(args)>3 else ''})"
NAMED={'white':'#ffffff','black':'#000000'}
def legacy_rgb(css):
    def rep(m):
        r, g, b, a = m.group(1), m.group(2), m.group(3), m.group(4)
        if a is None: return f'rgb({r}, {g}, {b})'
        alpha = float(a[:-1]) / 100 if a.endswith('%') else float(a)
        return f'rgba({r}, {g}, {b}, {alpha:.3g})'
    return re.sub(r'rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:/\s*([\d.]+%?))?\s*\)', rep, css)
COLOUR_MAP = lambda r, g, b: flip_snap(r, g, b)
def transform(css):
    css=legacy_rgb(css)
    css=re.sub(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b',hexrep,css)
    css=re.sub(r'(rgba?)\(([^)]*)\)',rgbarep,css)
    css=re.sub(r'(:\s*[^;{}]*?)\b(white|black)\b',lambda m:m.group(1)+hexrep(re.match(r'#(\w+)',NAMED[m.group(2)])),css)
    return css

import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/styles/docs-theme.css'
COLOR_PROPS = re.compile(r'^(--[\w-]+|color|background(-color|-image)?|background|border(-(top|right|bottom|left|block|inline)(-start|-end)?)?(-color)?|outline(-color)?|box-shadow|text-shadow|fill|stroke|caret-color|accent-color|text-decoration(-color)?|column-rule(-color)?|scrollbar-color|filter|-webkit-text-fill-color|stop-color)$')
HAS_COLOUR = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\(|\b(white|black)\b')
SKIP_SELECTOR = re.compile(r'original-|#levelDiagram|atlas-merged-layout|atlas-mf-panel|data-chart-theme="paper"|data-canvas-theme="silver"|tone-silver|tone-deep|skip-to-atlas')

def is_light_rule(decls):
    """A rule whose backgrounds are all light was written for a light context; keep it as is."""
    lums = []
    for p, v in decls:
        if not re.match(r'background(-color)?$', p.lower()): continue
        for h in re.findall(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b', v):
            if len(h) == 3: h = ''.join(c * 2 for c in h)
            lums.append(to_oklab(*(int(h[i:i + 2], 16) for i in (0, 2, 4)))[0])
        if re.search(r':?\b(white)\b', v): lums.append(1)
    return bool(lums) and min(lums) > 0.8
EXTRA = r"""
/* Read the Docs tokens: body #404040 on #fcfcfc, links #2980b9, rules #e1e4e5. */
:root {
  color-scheme: light;
  --page: #fcfcfc; --surface: #ffffff; --surface-muted: #f3f6f6; --surface-hover: #e5ebeb;
  --bg-0: #fcfcfc; --bg-1: #ffffff; --bg-2: #f3f6f6; --bg-3: #e5ebeb;
  --line: #e1e4e5; --border: #e1e4e5;
  --text-0: #404040; --text-1: #404040; --text-2: #404040; --text-3: #808080;
  --accent: #2980b9; --accent-strong: #2472a4; --accent-tint: #e7f2fa; --accent-border: #2980b9;
  --focus: #2980b9; --focus-halo: rgba(41, 128, 185, .3); --selected: #e7f2fa;
  --chart-background: #ffffff; --chart-callout-bg: #ffffff; --chart-callout-text: #2980b9; --chart-callout-border: #2980b9;
}
html { background: #edf0f2; }
body { background: #edf0f2; color: #404040; }
"""

def stylesheet_order():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    names = re.findall(r'href="src/styles/([\w-]+\.css)', html)
    ordered = []
    def visit(name):
        if name in ordered: return
        css = (ROOT / 'src/styles' / name).read_text(encoding='utf-8')
        for imported in re.findall(r"@import\s+url\(['\"]?\./([\w-]+\.css)", css):
            visit(imported)  # imports apply before the importing sheet's own rules
        ordered.append(name)
    for name in names: visit(name)
    return [n for n in ordered if n not in ('docs-theme.css', 'docs-layout.css', 'apple-hig.css', 'original-diagram.css')]

def strip_comments(css):
    return re.sub(r'/\*.*?\*/', '', css, flags=re.S)

def parse(css, i=0):
    """Return list of (prelude, body|children) blocks; nested for @-rules with blocks."""
    out = []
    n = len(css)
    while i < n:
        j = css.find('{', i); k = css.find('}', i)
        if k != -1 and (j == -1 or k < j):
            return out, k + 1
        if j == -1:
            break
        prelude = css[i:j].strip()
        semi = prelude.rfind(';')
        if semi != -1:
            prelude = prelude[semi + 1:].strip()
        if prelude.startswith('@') and re.match(r'@(media|supports|layer|container)', prelude):
            children, i = parse(css, j + 1)
            out.append((prelude, children))
        elif prelude.startswith('@'):
            depth, p = 1, j + 1
            while depth:
                depth += {'{': 1, '}': -1}.get(css[p], 0); p += 1
            i = p
        else:
            depth, p = 1, j + 1
            while depth:
                depth += {'{': 1, '}': -1}.get(css[p], 0); p += 1
            out.append((prelude, css[j + 1:p - 1]))
            i = p
    return out, i

def declarations(body):
    parts, depth, cur = [], 0, ''
    for ch in body:
        if ch == '(': depth += 1
        if ch == ')': depth -= 1
        if ch == ';' and depth == 0:
            parts.append(cur); cur = ''
        else:
            cur += ch
    parts.append(cur)
    for part in parts:
        if ':' not in part: continue
        prop, value = part.split(':', 1)
        yield prop.strip(), value.strip()

SHADOW = re.compile(r'^(box-shadow|text-shadow|filter)$')
def shadow(value):
    """Shadows stay dark on a light page: neutral ink at a lighter alpha; coloured glows keep hue."""
    def colour(r, g, b, a):
        L, x, y = to_oklab(r, g, b)
        if math.hypot(x, y) > 0.06:
            r, g, b = flip(r, g, b)
            return f'rgba({r}, {g}, {b}, {a:.3g})'
        return f'rgba(31, 41, 51, {min(a, 1) * 0.35:.3g})'
    def hexrep(m):
        h = m.group(1)
        if len(h) in (3, 4): h = ''.join(c * 2 for c in h)
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1
        return colour(*(int(h[i:i + 2], 16) for i in (0, 2, 4)), a)
    def rgbarep(m):
        args = [x.strip() for x in m.group(2).split(',')]
        if len(args) < 3 or not all(re.fullmatch(r'[\d.]+', x) for x in args[:3]): return m.group(0)
        return colour(*(float(x) for x in args[:3]), float(args[3]) if len(args) > 3 else 1)
    value = legacy_rgb(value)
    value = re.sub(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b', hexrep, value)
    return re.sub(r'(rgba?)\(([^)]*)\)', rgbarep, value)

def snap_only(value):
    global COLOUR_MAP
    previous, COLOUR_MAP = COLOUR_MAP, lambda r, g, b: snap(round(r), round(g), round(b))
    try: return transform(value)
    finally: COLOUR_MAP = previous

def emit(blocks, indent=''):
    lines = []
    for prelude, body in blocks:
        if isinstance(body, list):
            inner = emit(body, indent + '  ')
            if inner:
                lines.append(f'{indent}{prelude} {{'); lines.extend(inner); lines.append(f'{indent}}}')
            continue
        if SKIP_SELECTOR.search(prelude) or prelude.startswith('@'):
            continue
        decls = [(p, v) for p, v in declarations(body) if COLOR_PROPS.match(p.lower()) and HAS_COLOUR.search(v)]
        if not decls: continue
        if is_light_rule(decls):
            # Light originals were overridden by later dark rules; restate them unchanged.
            text = '; '.join(f'{p}: {snap_only(v)}' for p, v in decls)
            lines.append(f"{indent}{' '.join(prelude.split())} {{ {text}; }}")
            continue
        text = '; '.join(f'{p}: {shadow(v) if SHADOW.match(p.lower()) else transform(v)}' for p, v in decls)
        selector = ' '.join(prelude.split())
        lines.append(f'{indent}{selector} {{ {text}; }}')
    return lines

def generate():
    chunks = ['/* Generated compatibility layer from legacy component styles — do not edit by hand. */',
              '/* docs-layout.css owns structure; apple-hig.css owns final presentation. */']
    for name in stylesheet_order():
        css = strip_comments((ROOT / 'src/styles' / name).read_text(encoding='utf-8'))
        blocks, _ = parse(css)
        lines = emit(blocks)
        if lines:
            chunks.append(f'\n/* {name} */'); chunks.extend(lines)
    chunks.append(EXTRA)
    return '\n'.join(chunks) + '\n'

if __name__ == '__main__':
    result = generate()
    if '--check' in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding='utf-8') != result:
            sys.exit('src/styles/docs-theme.css is stale; run python3 -B scripts/generate-light-theme.py')
        print('Light theme is current.')
    else:
        OUT.write_text(result, encoding='utf-8'); print(f'Wrote {OUT.relative_to(ROOT)} ({len(result)} bytes)')
