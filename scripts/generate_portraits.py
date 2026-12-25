#!/usr/bin/env python3
"""Draws the 16 engineer portraits as SVG and renders 384x384 transparent PNGs (needs rsvg-convert)."""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SVG_DIR = ROOT / 'design/bench-to-fab-assets/assets/engineers'
PNG_DIR = ROOT / 'assets/engineers'
INK = '#162A4C'
# skin, shadow
SKIN = {'a': ('#F6CFAE', '#E2AE8A'), 'b': ('#E9B589', '#D09468'), 'c': ('#C98E63', '#AD744C'), 'd': ('#A06A45', '#855232')}
HAIR = {'black': ('#1F2333', '#3A4260'), 'brown': ('#4A2E22', '#6E4835'), 'chestnut': ('#7A3F28', '#A35C3C'), 'blue': ('#243B63', '#3D5C91')}
# name, skin, hair colour, hair style, face, outfit, outfit colour, extras
CAST = [
 ('mika','b','black','ponytail','oval','labcoat','#1A73E8',()),
 ('enzo','c','black','spiky','square','polo','#0EA5E9',()),
 ('aya','a','brown','bob','round','smock','#22D3EE',('glasses',)),
 ('noah','d','black','buzz','square','vest','#F97316',('beard',)),
 ('bea','b','chestnut','curly','round','hoodie','#8B5CF6',()),
 ('raf','c','black','sidepart','long','blazer','#23406E',('glasses','goatee')),
 ('lex','a','brown','quiff','oval','hoodie','#15803D',('headset',)),
 ('sam','d','black','afro','oval','smock','#60A5FA',()),
 ('kit','a','blue','pixie','long','vest','#1A73E8',('goggles',)),
 ('toni','c','brown','bun','oval','polo','#EF6A4D',('round_glasses',)),
 ('jules','b','chestnut','long','long','blazer','#6D28D9',('earrings',)),
 ('rei','a','black','bangs','round','labcoat','#0369A1',()),
 ('camila','c','brown','wavy','oval','blazer','#15803D',('earrings',)),
 ('luis','b','black','undercut','square','polo','#1255B2',('mustache',)),
 ('priya','d','black','braid','oval','labcoat','#C28312',('glasses',)),
 ('theo','a','chestnut','curtains','square','smock','#22C55E',('loupe',)),
]

def p(d, fill, stroke=INK, w=7, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'

def c(x, y, r, fill, stroke=INK, w=7):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{w}"/>'

FACES = {
 'oval':   'M128 150C128 98 154 78 192 78S256 98 256 150C256 214 226 250 192 250S128 214 128 150Z',
 'round':  'M124 154C124 100 152 80 192 80S260 100 260 154C260 210 232 244 192 244S124 210 124 154Z',
 'square': 'M128 146C128 98 154 80 192 80S256 98 256 146L252 200Q244 224 216 244Q192 254 168 244Q140 224 132 200Z',
 'long':   'M132 148C132 96 156 74 192 74S252 96 252 148C252 220 222 258 192 258S132 220 132 148Z',
}

def hair_back(s, col):
    f = col[0]
    if s == 'ponytail': return p('M236 98C312 96 318 190 280 244C288 196 270 176 244 170Z', f)
    if s == 'bob': return p('M108 160C100 72 150 52 192 52S284 72 276 160L282 236Q246 252 228 222L156 222Q138 252 102 236Z', f)
    if s == 'long': return p('M112 150C106 66 150 48 192 48S278 66 272 150C272 220 300 270 280 300Q240 316 224 260L160 260Q144 316 104 300C84 270 112 220 112 150Z', f)
    if s == 'wavy': return p('M112 140C112 66 152 50 192 50S272 66 272 140Q298 170 276 198Q304 232 272 258Q280 296 232 286L152 286Q104 296 112 258Q80 232 108 198Q86 170 112 140Z', f)
    if s == 'curly':
        return ''.join(c(x, y, 30, f) for x, y in [(120,130),(132,92),(164,66),(206,62),(244,82),(264,122),(268,168),(116,174),(254,208),(130,212)])
    if s == 'afro': return c(192, 128, 100, f)
    if s == 'bun': return c(192, 58, 34, f)
    if s == 'braid':
        return ''.join(c(x, y, r, f) for x, y, r in [(258,180,24),(268,214,23),(272,248,21),(274,280,18)]) + c(276, 306, 11, '#F5B82E')
    return ''

FRONT = {
 'ponytail': 'M126 156C112 80 160 62 196 64C244 66 270 98 258 160C244 130 232 112 222 100C200 128 160 138 130 138Z',
 'spiky':    'M128 140L116 96L144 100L148 56L176 78L204 46L220 76L256 62L250 98L276 108L256 146C244 112 220 108 192 112S140 112 128 140Z',
 'bob':      'M126 170C108 82 152 64 192 64S276 82 258 170L246 126Q214 138 184 104Q166 134 138 134Z',
 'buzz':     'M128 138C128 92 156 74 192 74S256 92 256 138C240 108 220 104 192 104S144 108 128 138Z',
 'curly':    'M128 142Q118 100 150 92Q158 66 190 78Q220 60 236 90Q270 98 256 142Q238 112 214 120Q192 98 170 120Q146 108 128 142Z',
 'sidepart': 'M128 156C112 86 148 62 196 62C250 62 274 96 256 156C250 120 240 110 232 104C200 122 170 114 156 98C142 112 134 130 128 156Z',
 'quiff':    'M128 148C118 108 128 86 146 82C150 40 230 34 262 70C244 70 240 76 244 82C266 96 264 124 256 148C244 108 214 112 184 112S140 118 128 148Z',
 'afro':     'M128 146C128 96 156 80 192 80S256 96 256 146C244 116 222 108 192 108S140 116 128 146Z',
 'pixie':    'M124 184C102 90 148 56 204 60C252 64 278 100 260 166L248 122C212 118 190 108 178 94C170 120 150 132 138 136Z',
 'bun':      'M126 160C114 90 150 70 192 70S270 90 258 160C248 118 224 100 192 98C160 100 136 118 126 160Z',
 'long':     'M126 178C110 86 150 62 192 62S274 86 258 178C250 126 222 98 196 88C180 118 150 138 130 140Z',
 'bangs':    'M122 196C100 66 160 58 192 58S284 66 262 196L246 196L246 128Q192 116 138 128L138 196Z',
 'wavy':     'M126 164C112 86 150 62 192 62S272 86 258 164Q250 112 214 98Q200 122 172 112Q152 140 126 164Z',
 'undercut': 'M136 122C130 70 172 48 222 58C262 66 270 100 254 126C232 100 196 112 136 122Z',
 'braid':    'M126 162C112 86 150 68 192 68S272 86 258 162C248 120 220 96 192 94C164 96 136 120 126 162Z',
 'curtains': 'M124 178C108 84 154 64 192 74C230 64 276 84 260 178C248 130 214 112 192 86C170 112 136 130 124 178Z',
}

def outfit(kind, col, skin):
    body = 'M52 384C56 300 100 274 152 262L192 284L232 262C284 274 328 300 332 384Z'
    o = p(body, col)
    o += p('M250 272C292 290 320 318 325 380L272 380Z', '#000', 'none', 0, 'opacity="0.14"')
    if kind == 'labcoat':
        o = p(body, '#FFFFFF') + p('M152 264L192 300L232 264L222 384L162 384Z', col)
        o += p('M152 262L134 306L156 312L148 336L182 376M232 262L250 306L228 312L236 336L202 376', 'none')
        o += p('M254 340L296 340L293 370L258 370Z', '#E6F0FD', INK, 5)
    elif kind == 'polo':
        o += p('M152 262L192 288L170 312L140 278ZM232 262L192 288L214 312L244 278Z', '#FFFFFF', INK, 6)
        o += p('M192 292V350', 'none') + c(192, 310, 4, INK, INK, 0) + c(192, 332, 4, INK, INK, 0)
    elif kind == 'smock':
        o += p('M160 260L192 280L224 260L224 278L192 300L160 278Z', '#E6F0FD', INK, 6) + p('M192 300V384', 'none')
        o += p('M236 324H284V356H236Z', '#FFFFFF', INK, 5) + p('M244 336H276M244 346H264', 'none', INK, 4)
    elif kind == 'vest':
        o = p(body, '#23406E') + p('M104 290C120 274 136 266 156 262L192 340L228 262C248 266 264 274 280 290L292 384L92 384Z', col)
        o += p('M100 352H174M210 352H284', 'none', '#FDE073', 16) + p('M192 340V384', 'none')
    elif kind == 'hoodie':
        o += p('M140 266Q150 314 192 318Q234 314 244 266L224 256Q214 288 192 288Q170 288 160 256Z', col)
        o += p('M172 314L168 358M212 314L216 358', 'none', '#FFFFFF', 7)
    elif kind == 'blazer':
        o += p('M150 263L192 360L234 263L192 284Z', '#FFFFFF') + p('M150 263L126 300L150 308L140 324L192 368M234 263L258 300L234 308L244 324L192 368', 'none')
        o += c(268, 328, 9, '#F5B82E', INK, 4)
    return o

def extras(names, hc):
    o = ''
    if 'beard' in names: o += p('M132 182Q140 250 192 252Q244 250 252 182Q240 212 220 210Q192 196 164 210Q144 212 132 182Z', hc[0], INK, 5) + p('M174 218Q192 230 210 218', 'none', '#FFFFFF', 6)
    if 'goatee' in names: o += p('M174 232Q192 226 210 232Q208 256 192 256Q176 256 174 232Z', hc[0], INK, 4)
    if 'mustache' in names: o += p('M164 208Q178 192 192 202Q206 192 220 208Q206 210 192 207Q178 210 164 208Z', hc[0], INK, 4)
    if 'glasses' in names: o += p('M140 152H180V184Q160 194 140 184ZM204 152H244V184Q224 194 204 184ZM180 162Q192 154 204 162', 'none', INK, 6)
    if 'round_glasses' in names: o += c(162, 168, 24, 'none', '#C28312', 6) + c(222, 168, 24, 'none', '#C28312', 6) + p('M186 164Q192 158 198 164', 'none', '#C28312', 6)
    if 'goggles' in names: o += p('M126 112Q192 90 258 112', 'none', INK, 10) + p('M144 96H184V124Q164 134 144 124ZM200 96H240V124Q220 134 200 124Z', '#22D3EE', INK, 6)
    if 'headset' in names: o += p('M122 170C112 40 272 40 262 170', 'none', INK, 13) + p('M112 146H134V200H112ZM250 146H272V200H250Z', '#F5B82E', INK, 7) + p('M122 198Q128 232 164 228', 'none', INK, 6) + c(168, 228, 8, INK)
    if 'earrings' in names: o += c(128, 204, 8, '#F5B82E', INK, 4) + c(256, 204, 8, '#F5B82E', INK, 4)
    if 'loupe' in names: o += p('M128 138Q160 118 204 130', 'none', INK, 8) + c(222, 160, 27, 'none', '#64748B', 12) + c(222, 160, 33, 'none', INK, 4)
    return o

def portrait(name, sk, hair, style, face, kind, col, ex):
    skin, shade = SKIN[sk]
    hc = HAIR[hair]
    s = hair_back(style, hc)
    s += p('M164 222H220V272Q192 298 164 272Z', skin) + p('M168 236Q192 262 216 236L216 250Q192 272 168 250Z', shade, 'none', 0)
    s += outfit(kind, col, skin)
    s += c(129, 172, 17, skin) + c(255, 172, 17, skin)
    s += p(FACES[face], skin)
    s += p('M232 108Q260 160 240 208Q230 228 214 238Q240 196 232 108Z', shade, 'none', 0, 'opacity="0.55"')
    for x in (162, 222):
        s += f'<ellipse cx="{x}" cy="168" rx="8" ry="11" fill="{INK}"/>' + c(x + 3, 164, 3, '#FFFFFF', 'none', 0)
    s += p('M146 146Q162 136 178 144M206 144Q222 136 238 146', 'none', hc[0], 8)
    s += p('M192 174Q186 194 196 196', 'none', shade, 6)
    s += p('M170 214Q192 232 214 214', 'none', INK, 7)
    s += c(148, 196, 11, '#EF6A4D', 'none', 0).replace('/>', ' opacity="0.25"/>') + c(236, 196, 11, '#EF6A4D', 'none', 0).replace('/>', ' opacity="0.25"/>')
    s += p(FRONT[style], hc[0])
    s += p('M150 100Q170 82 196 82', 'none', hc[1], 8)
    s += extras(ex, hc)
    # Inset keeps the head and shoulders inside a circular crop.
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384" width="384" height="384"><g transform="translate(19 23) scale(0.9)">{s}</g></svg>\n'

SVG_DIR.mkdir(parents=True, exist_ok=True)
for i, row in enumerate(CAST, 1):
    svg = SVG_DIR / f'eng_{i:02d}.svg'
    svg.write_text(portrait(*row))
    subprocess.run(['rsvg-convert', str(svg), '-o', str(PNG_DIR / f'eng_{i:02d}.png')], check=True)
print('wrote', len(CAST), 'portraits')
