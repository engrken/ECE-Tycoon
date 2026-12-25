#!/usr/bin/env python3
"""Draws the 24 equipment illustrations as SVG and renders 384x384 transparent PNGs (needs rsvg-convert)."""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SVG_DIR = ROOT / 'design/bench-to-fab-assets/assets/equipment'
PNG_DIR = ROOT / 'assets/equipment'

INK, NAVY, BLUE, WHITE, GOLD = '#162A4C', '#23406E', '#1A73E8', '#FFFFFF', '#F5B82E'
TEAL, CYAN, GREEN, AMBER, VIOLET, CORAL = '#0EA5E9', '#22D3EE', '#22C55E', '#F97316', '#8B5CF6', '#EF6A4D'
GREY, LIGHT, PALE, SCREEN, PCB = '#64748B', '#CBD5E1', '#E6F0FD', '#0F1E38', '#15803D'

def P(d, fill='none', stroke=INK, w=6):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
def R(x, y, w, h, fill, r=8, sw=6, stroke=INK):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def C(x, y, r, fill, sw=6, stroke=INK):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def E(x, y, rx, ry, fill, sw=6, stroke=INK):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def cable(d, col, w=8):
    return P(d, stroke=INK, w=w + 7) + P(d, stroke=col, w=w)
def shade(d, o=0.18):
    return f'<path d="{d}" fill="#000000" opacity="{o}"/>'
def box(x, y, w, h, fill, d=22):
    """Soft-isometric cabinet: lit top, shaded right side. Light comes from the upper left."""
    top = f'M{x} {y}L{x+d} {y-d}H{x+w+d}L{x+w} {y}Z'
    side = f'M{x+w} {y}L{x+w+d} {y-d}V{y+h-d}L{x+w} {y+h}Z'
    return (P(top, fill) + f'<path d="{top}" fill="#FFFFFF" opacity="0.4"/>' + P(top) +
            P(side, fill) + shade(side, .28) + P(side) + R(x, y, w, h, fill, 3))
def screen(x, y, w, h, kind):
    o = R(x, y, w, h, SCREEN, 6)
    m = y + h / 2
    s = w / 100
    if kind == 'sine':
        o += P(f'M{x+10} {m}C{x+20*s} {m-h*.45} {x+35*s} {m-h*.45} {x+50*s} {m}S{x+80*s} {m+h*.45} {x+w-10} {m}', stroke=GREEN, w=5)
    elif kind == 'logic':
        for i, col in enumerate((GREEN, CYAN, GOLD)):
            yy = y + h * (.3 + i * .27)
            step = (w - 20) / 8
            d = f'M{x+10} {yy}'
            for k in range(8):
                d += f'V{yy - (h*.14 if (k*(i+1)+i) % 3 else 0)}h{step}'
            o += P(d, stroke=col, w=4)
    elif kind == 'spectrum':
        pts = [.12, .18, .14, .3, .82, .34, .16, .55, .2, .13]
        o += P('M' + 'L'.join(f'{x+10+i*(w-20)/9:.0f} {y+h-8-v*(h-14):.0f}' for i, v in enumerate(pts)), stroke=GOLD, w=4)
    elif kind == 'smith':
        o += C(x + w/2, m, h*.38, 'none', 3, CYAN) + C(x + w/2 + h*.19, m, h*.19, 'none', 3, CYAN)
        o += P(f'M{x+w/2-h*.38} {m}h{h*.76}', stroke=CYAN, w=3) + P(f'M{x+w*.3} {m+8}Q{x+w*.5} {y+6} {x+w*.66} {m}', stroke=GOLD, w=4)
    elif kind == 'bars':
        for i, v in enumerate((.6, .35)):
            o += R(x + 10, y + h*(.2 + i*.4), (w - 20)*v + 10, h*.2, (GREEN, AMBER)[i], 3, 0)
    return o
def knobs(x, y, n, gap, r=11, col=LIGHT):
    return ''.join(C(x + i*gap, y, r, col, 5) + P(f'M{x+i*gap} {y}v-{r-2}', w=4) for i in range(n))
def jacks(x, y, cols, gap=28):
    return ''.join(C(x + i*gap, y, 9, c, 5) for i, c in enumerate(cols))
def lamp(x, y, col):
    return C(x, y, 8, col, 4)
def beacon(x, y):
    return R(x, y, 16, 14, GREEN, 3, 4) + R(x, y-14, 16, 14, GOLD, 3, 4) + R(x, y-28, 16, 14, CORAL, 3, 4)
def board(x, y, w, h):
    o = R(x, y, w, h, PCB, 4, 5)
    o += R(x + w*.12, y + h*.25, w*.22, h*.5, SCREEN, 2, 3) + R(x + w*.45, y + h*.2, w*.16, h*.3, GOLD, 2, 3)
    o += R(x + w*.68, y + h*.35, w*.2, h*.4, SCREEN, 2, 3)
    return o
def wafer(x, y, rx, ry, col=VIOLET):
    o = E(x, y, rx, ry, col, 5)
    for k in (-.45, 0, .45):
        o += P(f'M{x+rx*k} {y-ry*.8}V{y+ry*.8}M{x-rx*.8} {y+ry*k}H{x+rx*.8}', stroke='#DDD6FE', w=3)
    return o
def feet(*xs, y=322):
    return ''.join(R(x, y, 26, 18, NAVY, 4, 5) for x in xs)

ART = {}
def art(name):
    def keep(fn):
        ART[name] = fn()
        return fn
    return keep

@art('bench_01_soldering_iron')
def _():
    o = E(130, 306, 92, 30, NAVY) + R(66, 270, 128, 36, BLUE, 8) + E(96, 270, 24, 9, GOLD, 5)
    o += P('M108 270C96 240 164 232 150 202M130 270C118 244 188 232 170 200', stroke=GREY, w=8)
    o += cable('M300 74C346 120 352 250 290 300S220 340 196 296', NAVY, 9)
    o += P('M250 62L312 100L232 222L176 186Z', BLUE) + P('M222 104L280 140L254 180L196 144Z', NAVY)
    o += P('M186 184L224 208L206 236L170 214Z', LIGHT) + P('M174 216L204 234L120 318L112 312Z', GREY)
    o += P('M112 312L96 340L120 318Z', GOLD) + P('M82 316q-16-20 0-38q14-18 0-36', stroke=LIGHT, w=8)
    return o

@art('bench_02_digital_multimeter')
def _():
    o = box(116, 58, 150, 252, GOLD, 18) + R(132, 76, 118, 74, '#DCFCE7', 6)
    o += P('M150 98h16v18h-16zm0 18v18h16v-18M182 98h16v18h-16v18h16M214 98h16v36M214 116h16', w=5) + C(174, 134, 3, INK, 0)
    o += C(191, 204, 40, NAVY) + P('M191 204L214 178', stroke=WHITE, w=9) + ''.join(C(x, y, 4, INK, 0) for x, y in [(140,188),(150,166),(232,166),(242,188),(140,224),(242,224)])
    o += jacks(156, 282, (CORAL, GREY, CORAL), 36)
    o += cable('M192 282C192 366 96 372 70 300', '#1F2333') + cable('M156 282C150 340 330 380 334 290', CORAL)
    o += P('M70 300L48 214', stroke=INK, w=24) + P('M70 300L48 214', stroke=GREY, w=12) + P('M48 214L38 176', w=8)
    o += P('M334 290L348 204', stroke=INK, w=24) + P('M334 290L348 204', stroke=CORAL, w=12) + P('M348 204L356 164', w=8)
    return o

@art('bench_03_hot_air_rework')
def _():
    o = feet(66, 196) + box(52, 168, 186, 154, BLUE)
    o += screen(72, 188, 92, 46, 'bars') + knobs(94, 280, 3, 50, 17) + lamp(196, 210, GREEN)
    o += cable('M238 270C300 340 372 260 322 170', NAVY, 16)
    o += P('M290 70L342 62L338 178L304 178Z', NAVY) + R(300, 178, 42, 42, LIGHT, 4) + R(310, 220, 22, 30, GREY, 3)
    o += P('M308 266q-10 16 0 30M322 266q10 16 0 34M336 262q16 14 10 28', stroke=AMBER, w=8)
    return o

@art('bench_04_logic_analyzer')
def _():
    o = box(86, 68, 232, 134, NAVY) + screen(102, 84, 200, 100, 'logic')
    o += R(130, 224, 144, 44, GREY, 8) + lamp(154, 246, GREEN) + lamp(180, 246, CYAN)
    o += cable('M274 246C330 246 340 210 316 190', LIGHT)
    for i, col in enumerate((CORAL, AMBER, GOLD, GREEN, CYAN, VIOLET)):
        x = 140 + i*24
        ex = 66 + i*50
        o += cable(f'M{x} 268C{x} 300 {ex} 286 {ex} 316', col, 6) + R(ex-9, 312, 18, 28, col, 4, 5) + P(f'M{ex} 340v14', w=5)
    return o

@art('bench_05_oscilloscope')
def _():
    o = feet(58, 270) + box(40, 100, 286, 222, LIGHT)
    o += screen(58, 120, 178, 138, 'sine') + P('M62 189H232M147 124V254', stroke=GREY, w=2)
    o += knobs(264, 140, 2, 36, 12, BLUE) + knobs(264, 182, 2, 36, 12, GOLD) + knobs(282, 228, 1, 0, 20)
    o += jacks(78, 290, (GOLD, CYAN, VIOLET, GREEN), 44)
    o += cable('M78 290C60 372 10 330 24 250', NAVY) + P('M24 250L20 206', stroke=INK, w=22) + P('M24 250L20 206', stroke=GOLD, w=10) + P('M20 206l-2-24', w=6)
    return o

@art('bench_06_thermal_camera')
def _():
    o = P('M168 222L236 218L262 338L196 346Z', NAVY) + P('M170 244q-26 14-4 40', stroke=CORAL, w=16)
    o += box(84, 82, 206, 146, GREY, 26) + R(104, 100, 164, 108, '#3B1D6E', 8)
    o += E(190, 156, 62, 40, VIOLET, 0) + E(194, 156, 42, 28, CORAL, 0) + E(198, 154, 25, 18, AMBER, 0) + E(200, 152, 11, 9, '#FDE073', 0)
    o += P('M170 122v-10M170 122h-10M216 188v10M216 188h10', stroke=WHITE, w=4)
    o += R(50, 116, 34, 76, NAVY, 10) + E(50, 154, 14, 30, CYAN)
    return o

@art('factory_01_stencil_printer')
def _():
    o = feet(64, 272) + box(44, 214, 270, 108, NAVY) + R(64, 240, 100, 44, LIGHT) + knobs(214, 262, 2, 42)
    o += P('M62 214L104 160H296L268 214Z', LIGHT) + P('M100 204L124 172H260L244 204Z', PCB, w=4)
    o += ''.join(R(132 + i*26, 180 + j*12, 12, 6, LIGHT, 1, 2) for i in range(4) for j in range(2))
    o += R(60, 62, 24, 150, GREY, 4) + R(290, 62, 24, 150, GREY, 4) + R(52, 50, 270, 32, BLUE)
    o += R(164, 82, 48, 30, NAVY, 4) + P('M188 112v22') + P('M142 134H234L220 178H152Z', GOLD)
    return o

@art('factory_02_pick_and_place')
def _():
    o = feet(58, 282) + box(40, 226, 286, 96, LIGHT) + R(58, 248, 98, 40, BLUE) + lamp(276, 268, GREEN) + lamp(302, 268, CORAL)
    o += R(46, 92, 20, 134, GREY, 4) + R(314, 80, 20, 134, GREY, 4) + R(40, 84, 300, 30, NAVY)
    o += R(122, 72, 108, 62, BLUE) + lamp(206, 92, CYAN)
    for x in (140, 172, 204):
        o += R(x-7, 134, 14, 34, LIGHT, 2, 5) + P(f'M{x} 168v18', w=6)
    o += R(162, 188, 22, 14, SCREEN, 2, 4) + board(104, 204, 148, 30)
    o += ''.join(C(x, 208, 16, GOLD, 5) + C(x, 208, 4, INK, 0) for x in (72, 290))
    return o

@art('factory_03_reflow_oven')
def _():
    o = feet(52, 138, 224, 300) + P('M18 242H366', stroke=INK, w=26) + P('M18 242H366', stroke=GREY, w=14)
    o += box(62, 128, 248, 118, LIGHT, 28) + R(62, 236, 248, 86, NAVY, 3)
    for i, col in enumerate((GOLD, AMBER, CORAL, TEAL)):
        x = 76 + i*58
        o += R(x, 146, 46, 46, col, 6) + P(f'M{x+10} 160h26M{x+10} 176h26', w=4)
    o += R(60, 214, 26, 34, SCREEN, 2, 5) + R(286, 214, 26, 34, SCREEN, 2, 5) + board(14, 224, 56, 20) + board(318, 224, 54, 20)
    o += R(150, 260, 86, 40, SCREEN, 4) + P('M160 290l18-14 14 0 18-10 14 24', stroke=AMBER, w=4)
    o += R(120, 78, 36, 28, GREY, 3) + R(232, 78, 36, 28, GREY, 3) + beacon(318, 110)
    return o

@art('factory_04_wave_solder')
def _():
    o = feet(58, 282) + box(42, 220, 284, 102, BLUE) + R(70, 242, 110, 56, NAVY) + knobs(230, 270, 3, 36, 12)
    o += P('M62 220L84 188H304L292 220Z', GREY)
    o += P('M96 212C132 212 140 150 180 150S212 212 278 212Z', LIGHT) + P('M132 196q20-32 48-32', stroke=WHITE, w=8)
    o += P('M24 168L344 96', stroke=INK, w=20) + P('M24 168L344 96', stroke=GOLD, w=8)
    o += '<g transform="rotate(-12.7 182 122)">' + board(130, 108, 108, 26) + ''.join(P(f'M{x} 134v14', stroke=GREY, w=5) for x in range(142, 232, 18)) + '</g>'
    return o

@art('factory_05_aoi_scanner')
def _():
    o = feet(68, 266) + box(52, 252, 254, 70, NAVY) + lamp(82, 286, GREEN) + R(120, 272, 120, 28, SCREEN, 4)
    o += R(54, 78, 28, 174, LIGHT, 4) + R(280, 78, 28, 174, LIGHT, 4) + box(54, 56, 254, 56, LIGHT, 18)
    o += R(146, 112, 70, 38, NAVY, 4) + C(181, 156, 25, GREY) + C(181, 156, 11, CYAN, 4)
    o += P('M162 172L106 236H256L200 172Z', '#BFF3FA', CYAN, 3) + board(100, 222, 162, 32)
    o += P('M108 238H254', stroke=CORAL, w=5) + P('M234 84l10 11 20-22', stroke=GREEN, w=9)
    return o

@art('factory_06_xray_inspector')
def _():
    o = feet(56, 214) + box(42, 66, 214, 256, LIGHT, 24) + R(64, 92, 170, 130, SCREEN, 10)
    o += R(86, 126, 126, 68, '#1D4E5F', 4, 3, CYAN) + ''.join(C(x, y, 8, '#BFF3FA', 0) for x in (108, 134, 160, 186) for y in (144, 172))
    o += C(160, 172, 14, 'none', 4, CORAL) + R(64, 244, 170, 52, NAVY) + lamp(90, 270, GREEN) + knobs(194, 270, 1, 0, 14)
    o += C(311, 126, 40, GOLD) + C(311, 126, 8, INK, 0)
    for d in ('M311 116L299 94H323Z', 'M320 131L345 131L333 152Z', 'M302 131L277 131L289 152Z'):
        o += P(d, INK, w=3)
    o += R(286, 232, 66, 46, SCREEN, 4) + P('M319 278v30M296 310h46')
    return o

@art('rf_01_programmable_psu')
def _():
    o = feet(58, 270) + box(42, 122, 284, 200, BLUE) + screen(60, 142, 160, 90, 'bars')
    o += knobs(258, 164, 1, 0, 24) + knobs(258, 222, 1, 0, 18) + lamp(306, 154, GREEN) + P('M306 196v-18', w=5)
    o += jacks(86, 284, (CORAL, '#1F2333', GREEN, CORAL, '#1F2333'), 44) + P('M62 252H306', stroke=NAVY, w=4)
    o += P('M198 40L166 88H190L176 122L224 68H198L214 40Z', GOLD)
    return o

@art('rf_02_dc_electronic_load')
def _():
    o = feet(58, 270) + box(42, 130, 284, 192, GREY)
    o += ''.join(P(f'M{80+i*28} 120l14-14', w=6) for i in range(8))
    o += R(62, 152, 130, 70, SCREEN, 6) + P('M76 206L104 172L134 190L178 166', stroke=AMBER, w=5)
    o += C(264, 204, 54, NAVY) + ''.join(P(f'M264 204q{a} {b} {c} {d}', stroke=LIGHT, w=11) for a, b, c, d in [(4,-34,32,-26),(34,4,26,32),(-4,34,-32,26),(-34,-4,-26,-32)]) + C(264, 204, 10, GOLD, 4)
    o += knobs(84, 268, 2, 44, 14) + jacks(172, 290, (CORAL, '#1F2333'), 36)
    o += cable('M172 290C160 370 60 366 34 300', CORAL, 10) + cable('M208 290C220 366 320 372 350 300', '#1F2333', 10)
    return o

@art('rf_03_nanovna_analyzer')
def _():
    o = box(82, 112, 200, 200, NAVY, 18) + screen(100, 130, 164, 118, 'smith')
    o += knobs(128, 280, 3, 54, 13, GOLD) + R(282, 156, 26, 22, LIGHT, 3)
    for x, ex in ((124, 46), (240, 338)):
        o += R(x-16, 64, 32, 28, GOLD, 3) + P(f'M{x-10} 70v16M{x} 70v16M{x+10} 70v16', w=3)
        o += cable(f'M{x} 62C{x} 14 {ex} 20 {ex} 130', CYAN if x < 200 else AMBER, 10) + R(ex-14, 130, 28, 34, GOLD, 3)
    return o

@art('rf_04_spectrum_analyzer')
def _():
    o = feet(46, 288) + box(28, 104, 310, 218, NAVY) + screen(46, 124, 204, 140, 'spectrum')
    o += P('M50 160H246M50 196H246M50 232H246M98 128V260M148 128V260M198 128V260', stroke=GREY, w=1)
    o += ''.join(R(264 + i*30, 128 + j*28, 20, 18, LIGHT, 3, 4) for i in range(2) for j in range(3)) + knobs(288, 240, 1, 0, 23)
    o += jacks(70, 294, (GOLD,), 0) + jacks(116, 294, (GOLD,), 0) + R(160, 284, 92, 20, GREY, 3, 4)
    o += P('M298 80V34', w=10) + C(298, 30, 10, CORAL) + P('M276 14q-16 18 0 36M320 14q16 18 0 36', stroke=CYAN, w=7)
    return o

@art('rf_05_signal_generator')
def _():
    o = feet(46, 288) + box(28, 122, 310, 200, LIGHT) + screen(46, 142, 142, 82, 'sine')
    o += ''.join(R(204 + i*26, 142 + j*24, 18, 16, NAVY, 2, 3) for i in range(3) for j in range(4))
    o += knobs(304, 168, 1, 0, 23, BLUE) + jacks(264, 280, (GOLD, GOLD), 46)
    o += P('M50 280h16v-28h24v28h24v-28h24v28h20', stroke=BLUE, w=8)
    o += cable('M310 280C380 250 362 110 300 66', NAVY) + R(278, 48, 30, 28, GOLD, 3)
    return o

@art('rf_06_emc_chamber')
def _():
    o = box(40, 72, 284, 250, GREY, 26) + R(60, 92, 244, 212, '#1F3A5F', 4)
    for x in range(64, 290, 30):
        o += P(f'M{x} 94L{x+14} 130L{x+28} 94Z', TEAL, w=3) + P(f'M{x} 302L{x+14} 270L{x+28} 302Z', TEAL, w=3)
    for y in range(132, 250, 30):
        o += P(f'M62 {y}L98 {y+13}L62 {y+26}Z', BLUE, w=3)
    o += P('M128 262V176', w=9) + P('M112 156L168 178V118L112 140Z', GOLD)
    o += ''.join(P(f'M{x} {148-h}q18 {h} 0 {2*h}', stroke=CYAN, w=5) for x, h in ((184, 16), (202, 26), (220, 36)))
    o += R(240, 206, 48, 24, PCB, 3, 4) + P('M264 230v34M240 266h48', stroke=LIGHT, w=8)
    return o

@art('fab_01_wafer_slicer')
def _():
    o = feet(56, 278) + box(40, 260, 286, 62, NAVY) + lamp(72, 292, GREEN) + knobs(280, 292, 2, 28, 10)
    o += R(58, 92, 34, 168, LIGHT, 4) + R(58, 74, 200, 40, BLUE)
    o += C(212, 140, 62, LIGHT) + C(212, 140, 46, GREY, 4) + C(212, 140, 16, GOLD) + P('M212 78a62 62 0 0 1 62 62', stroke=WHITE, w=7)
    o += R(92, 200, 70, 46, GREY, 6) + E(127, 200, 35, 12, LIGHT)
    for i in range(4):
        o += wafer(236 + i*4, 244 - i*16, 56, 14)
    o += P('M180 196l-16 14M196 208l-6 20', stroke=GOLD, w=7)
    return o

@art('fab_02_spin_coater')
def _():
    o = feet(68, 266) + P('M48 204V292Q48 330 182 330T316 292V204Z', LIGHT) + E(182, 204, 134, 62, WHITE) + E(182, 208, 104, 45, NAVY)
    o += wafer(182, 208, 74, 30) + E(182, 208, 24, 10, CYAN, 4)
    o += P('M106 188q28-28 76-26M260 228q-30 24-80 24', stroke=CYAN, w=7)
    o += R(318, 80, 28, 150, GREY, 4) + P('M332 80H186', stroke=INK, w=30) + P('M332 80H186', stroke=LIGHT, w=18)
    o += R(168, 80, 36, 52, BLUE, 6) + P('M178 132h16l-8 24Z', GREY) + P('M186 164q-12 18 0 22q12-4 0-22Z', CYAN, w=4)
    o += screen(146, 286, 72, 30, 'bars')
    return o

@art('fab_03_photomask_aligner')
def _():
    o = feet(56, 278) + box(40, 252, 286, 70, LIGHT) + knobs(84, 288, 2, 40) + knobs(244, 288, 2, 40)
    o += E(182, 232, 96, 26, GREY) + wafer(182, 224, 76, 19)
    o += P('M70 190L112 160H286L254 190Z', '#BFF3FA') + P('M128 182l18-13h34l-18 13ZM196 182l18-13h34l-18 13Z', NAVY, w=3)
    o += P('M134 116L118 156H246L230 116Z', '#EDE9FE', VIOLET, 3) + box(122, 58, 112, 58, NAVY, 18) + lamp(178, 87, VIOLET)
    for x in (78, 300):
        o += R(x-10, 76, 24, 70, GREY, 4) + P(f'M{x+2} 76L{x+14 if x < 182 else x-10} 46', stroke=INK, w=20) + P(f'M{x+2} 146v30', w=8)
    return o

@art('fab_04_dry_etcher')
def _():
    o = feet(56, 278) + box(40, 262, 286, 60, NAVY) + screen(62, 276, 76, 32, 'bars') + knobs(264, 292, 2, 34, 11)
    o += P('M72 132V248Q72 266 182 266T292 248V132Z', LIGHT) + E(182, 132, 110, 30, GREY)
    o += C(182, 196, 54, '#3B1D6E') + E(182, 188, 40, 20, VIOLET, 0) + E(182, 186, 22, 11, '#C4B5FD', 0) + wafer(182, 222, 34, 9, CYAN)
    o += ''.join(C(x, y, 5, INK, 0) for x, y in [(182,148),(182,244),(134,196),(230,196)])
    o += R(146, 68, 72, 44, BLUE) + cable('M146 86C80 86 62 40 62 108', GOLD, 10) + cable('M218 86C300 86 316 60 316 150', GREEN, 10)
    o += R(304, 150, 26, 76, GREY, 6)
    return o

@art('fab_05_probe_station')
def _():
    o = feet(56, 278) + box(40, 272, 286, 50, NAVY) + knobs(78, 298, 3, 30, 9) + screen(230, 282, 72, 30, 'sine')
    o += E(182, 248, 120, 34, GREY) + wafer(182, 238, 96, 26)
    for x, sgn in ((52, 1), (312, -1)):
        o += R(x-24, 168, 48, 54, BLUE, 6) + knobs(x, 168, 1, 0, 13, GOLD)
        o += P(f'M{x+20*sgn} 190L{x+80*sgn} 206L{x+122*sgn} 238', w=14) + P(f'M{x+20*sgn} 190L{x+80*sgn} 206L{x+122*sgn} 238', stroke=GOLD, w=5)
    o += R(160, 54, 46, 98, LIGHT, 6) + R(150, 40, 66, 26, NAVY, 5) + P('M166 152h34l-8 28h-18Z', GREY) + lamp(183, 100, CYAN)
    return o

@art('fab_06_euv_stepper')
def _():
    o = feet(36, 100, 244, 310, y=328) + box(20, 150, 326, 180, LIGHT, 24) + R(40, 174, 190, 134, SCREEN, 8)
    o += P('M56 192L112 260L150 196L190 262', stroke=VIOLET, w=9) + ''.join(C(x, y, 0, NAVY) + R(x-16, y-7, 32, 14, CYAN, 4, 4) for x, y in ((56,192),(112,260),(150,196)))
    o += wafer(190, 278, 32, 10) + R(248, 176, 80, 132, NAVY, 6) + screen(260, 190, 56, 40, 'logic') + lamp(272, 258, GREEN) + lamp(300, 258, GOLD)
    o += box(52, 76, 96, 62, VIOLET, 16) + C(100, 107, 17, '#EDE9FE', 5) + P('M164 106H214', stroke=INK, w=30) + P('M164 106H214', stroke=GREY, w=18)
    o += box(214, 52, 88, 86, WHITE, 16) + R(228, 70, 60, 20, GOLD, 3, 4) + beacon(326, 108)
    return o

if __name__ == '__main__':
    SVG_DIR.mkdir(parents=True, exist_ok=True)
    for name, body in ART.items():
        svg = SVG_DIR / f'{name}.svg'
        ground = '<ellipse cx="192" cy="344" rx="150" ry="14" fill="#0F1E38" opacity="0.14"/>'
        svg.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384" width="384" height="384">{ground}<g transform="translate(15 15) scale(0.92)">{body}</g></svg>\n')
        subprocess.run(['rsvg-convert', str(svg), '-o', str(PNG_DIR / f'{name}.png')], check=True)
    print('wrote', len(ART), 'illustrations')
