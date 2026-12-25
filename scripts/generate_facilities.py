#!/usr/bin/env python3
"""Draws the 15 facility illustrations as SVG and renders 384x384 transparent PNGs (needs rsvg-convert)."""
import subprocess
import sys

sys.dont_write_bytecode = True
from generate_equipment import (ROOT, INK, NAVY, BLUE, WHITE, GOLD, TEAL, CYAN, GREEN, AMBER, VIOLET, CORAL,
                                GREY, LIGHT, PALE, SCREEN, PCB, P, R, C, E, box, screen, board, wafer, cable, beacon, lamp)

SVG_DIR = ROOT / 'design/bench-to-fab-assets/assets/facilities'
PNG_DIR = ROOT / 'assets/facilities'

def ground(col='#CBD5E1'):
    return P('M192 262L372 310L192 366L12 310Z', col)
def windows(x, y, n, gap, w=30, h=30, col='#BFF3FA'):
    return ''.join(R(x + i*gap, y, w, h, col, 3, 5) for i in range(n))
def door(x, y, w=44, h=64, col=NAVY):
    return R(x, y, w, h, col, 4) + C(x + w - 11, y + h/2, 4, GOLD, 0)
def sign(x, y, inner, col=WHITE, r=30):
    return C(x, y, r, col) + inner
def bench(x, y, w):
    return R(x, y, w, 16, '#C28312', 3) + R(x+10, y+16, 12, 40, NAVY, 2, 5) + R(x+w-22, y+16, 12, 40, NAVY, 2, 5)
def room(wall, trim):
    """Cutaway workshop: two walls and a floor, so the equipment inside stays visible."""
    return (ground('#B8C7DA') + P('M28 96L192 48V262L28 310Z', wall) + P('M192 48L356 96V310L192 262Z', wall) +
            '<path d="M192 48L356 96V310L192 262Z" fill="#000" opacity="0.14"/>' + P('M28 96L192 48L356 96', stroke=trim, w=18))

ART = {}
def art(name):
    def keep(fn):
        ART[name] = fn()
        return fn
    return keep

@art('garage-bench')
def _():
    o = ground() + box(52, 140, 256, 172, '#F1D6B8', 32) + P('M36 142L104 62H308L340 110L324 142Z', CORAL)
    o += R(84, 166, 192, 146, SCREEN, 4) + ''.join(R(84, 166 + i*11, 192, 11, LIGHT, 1, 4) for i in range(3))
    o += bench(104, 254, 152) + screen(116, 212, 62, 40, 'sine') + board(198, 236, 44, 18)
    o += P('M250 206l-22 44', stroke=GOLD, w=10) + P('M228 250l-8 6', w=5)
    return o

@art('diagnostic-bay')
def _():
    o = room(PALE, TEAL) + screen(52, 126, 108, 76, 'sine') + screen(224, 126, 108, 76, 'logic')
    o += bench(50, 260, 284) + box(76, 218, 74, 42, LIGHT, 12) + screen(84, 224, 42, 26, 'bars') + board(200, 238, 86, 22)
    o += C(262, 226, 34, '#BFF3FA', 9) + P('M286 250L320 284', w=15) + P('M244 226l12 12 22-24', stroke=GREEN, w=9)
    return o

@art('phone-repair')
def _():
    o = ground() + box(62, 126, 236, 186, WHITE, 30) + P('M46 126H330V158Q314 180 298 158Q282 180 266 158Q250 180 234 158Q218 180 202 158Q186 180 170 158Q154 180 138 158Q122 180 106 158Q90 180 74 158Q60 180 46 158Z', VIOLET)
    o += windows(82, 196, 1, 0, 108, 76) + door(222, 208, 56, 104, TEAL) + board(96, 240, 80, 22) + P('M116 236l24-26 24 10', stroke=GOLD, w=7)
    o += R(140, 24, 84, 116, NAVY, 16) + R(150, 40, 64, 78, CYAN, 4) + C(182, 129, 6, LIGHT, 0)
    o += P('M166 96l30-32m-4-6a14 14 0 1 0 16 16M162 92l8 8', stroke=WHITE, w=9)
    return o

@art('audio-amp')
def _():
    o = room('#FDE8D8', AMBER)
    for x in (46, 270):
        o += box(x, 164, 62, 116, NAVY, 14) + C(x+31, 196, 16, GREY, 5) + C(x+31, 244, 26, GREY, 5) + C(x+31, 244, 10, INK, 0)
    o += box(128, 236, 116, 56, '#C28312', 14) + ''.join(C(156 + i*30, 264, 10, LIGHT, 4) for i in range(3))
    for x in (150, 186, 222):
        o += R(x-11, 186, 22, 46, '#FFE7B0', 11, 5) + P(f'M{x-4} 224v-24l4 8 4-8v24', stroke=AMBER, w=3)
    o += P('M122 140h20l14-34 20 62 20-50 16 36 12-14h36', stroke=CORAL, w=8)
    return o

@art('psu-lab')
def _():
    o = ground() + box(48, 158, 176, 154, BLUE, 30) + windows(68, 184, 3, 50) + door(112, 248)
    o += R(246, 176, 86, 136, GREY, 6) + ''.join(P(f'M256 {y}h66', w=7) for y in range(196, 294, 18))
    o += C(280, 144, 30, '#B87333') + C(280, 144, 12, SCREEN, 5) + ''.join(P(f'M{x} 114v18', stroke=GOLD, w=6) for x in (268, 280, 292))
    o += P('M124 36L86 100H116L100 150L164 76H130L152 36Z', GOLD)
    return o

@art('plc-workshop')
def _():
    o = room('#E2E8F0', GOLD) + box(46, 132, 112, 146, LIGHT, 14) + R(58, 148, 88, 36, NAVY, 3) + R(58, 196, 88, 36, NAVY, 3)
    o += ''.join(lamp(72 + i*20, y, c) for y in (166, 214) for i, c in enumerate((GREEN, GREEN, GOLD, CORAL))) + screen(62, 242, 80, 26, 'logic')
    o += P('M172 300H346', w=30) + P('M172 300H346', stroke=GREY, w=18) + ''.join(R(x, 262, 36, 30, GOLD, 3) for x in (182, 312))
    o += R(236, 258, 56, 30, NAVY, 6) + P('M264 258L232 190L290 142', w=30) + P('M264 258L232 190L290 142', stroke=AMBER, w=18) + C(232, 190, 14, LIGHT) + C(264, 258, 14, LIGHT) + P('M290 142l28 0v30M290 142l12 28', w=10)
    return o

@art('avionics-depot')
def _():
    o = ground() + P('M36 310V170Q180 40 324 170V310Z', LIGHT) + P('M70 310V186Q180 96 290 186V310Z', SCREEN)
    o += P('M46 162Q180 54 314 162', stroke=BLUE, w=14)
    o += P('M180 160Q196 162 196 200L282 250V268L196 246L192 286L216 302V312L180 302L144 312V302L168 286L164 246L78 268V250L164 200Q164 162 180 160Z', WHITE)
    o += E(180, 190, 8, 16, CYAN, 4)
    o += R(326, 148, 30, 162, GREY, 3) + E(341, 132, 30, 20, WHITE) + P('M341 132L364 106', w=7) + P('M350 84q28 0 32 30', stroke=CYAN, w=7)
    return o

@art('smt-line')
def _():
    o = room('#DCFCE7', GREEN) + P('M36 280L352 280', w=34) + P('M36 280H352', stroke=GREY, w=22)
    for x, col in ((48, BLUE), (150, TEAL), (252, GREEN)):
        o += box(x, 164, 78, 80, col, 16) + windows(x+10, 176, 1, 0, 58, 32) + R(x+4, 244, 12, 26, NAVY, 2, 5) + R(x+62, 244, 12, 26, NAVY, 2, 5)
        o += P(f'M{x+39} 208v34', w=8) + R(x+30, 240, 18, 12, SCREEN, 2, 4) + beacon(x+60, 150)
    o += ''.join(board(x, 268, 56, 20) for x in (56, 158, 260)) + ''.join(R(x, 300, 24, 16, NAVY, 2, 4) for x in (60, 180, 300))
    return o

@art('reflow-hall')
def _():
    o = ground() + box(30, 190, 304, 122, LIGHT, 30)
    for x in (62, 152, 242):
        o += R(x, 64, 38, 112, GREY, 4) + R(x-6, 56, 50, 18, NAVY, 4) + P(f'M{x+8} 42q-14-14 0-26M{x+30} 42q14-14 0-26', stroke=AMBER, w=8)
    for i, col in enumerate((GOLD, AMBER, CORAL, AMBER, TEAL)):
        o += R(46 + i*56, 212, 46, 52, col, 5)
    o += P('M14 288H370', w=26) + P('M14 288H370', stroke=GREY, w=14) + ''.join(board(x, 272, 40, 18) for x in (22, 318))
    return o

@art('aoi-center')
def _():
    o = ground() + box(56, 130, 244, 182, WHITE, 30) + R(56, 130, 244, 34, TEAL, 3)
    o += C(178, 226, 66, NAVY) + C(178, 226, 48, LIGHT) + C(178, 226, 32, SCREEN) + C(178, 226, 18, CYAN, 4) + C(168, 216, 7, WHITE, 0)
    for d in ('M76 200V182H96', 'M280 200V182H260', 'M76 270V290H96', 'M280 270V290H260'):
        o += P(d, stroke=CORAL, w=9)
    o += R(132, 62, 92, 46, NAVY, 8) + P('M156 84l14 14 30-28', stroke=GREEN, w=11) + P('M178 108v22', w=10)
    return o

@art('rf-chamber')
def _():
    o = ground() + box(34, 168, 196, 144, GREY, 30) + R(52, 188, 160, 108, '#1F3A5F', 4)
    for x in range(56, 200, 30):
        o += P(f'M{x} 190L{x+13} 222L{x+26} 190Z', TEAL, w=3) + P(f'M{x} 294L{x+13} 262L{x+26} 294Z', TEAL, w=3)
    o += P('M92 260V236', w=8) + P('M78 230L128 246V206L78 224Z', GOLD) + ''.join(P(f'M{x} {242-h}q14 {h} 0 {2*h}', stroke=CYAN, w=5) for x, h in ((142, 12), (160, 20), (178, 28)))
    o += P('M300 312L318 104L336 312M304 264L332 230M306 220L330 190M310 180L326 150', stroke=INK, w=8) + C(318, 96, 11, CORAL)
    for r in (30, 52):
        o += P(f'M{318-r*.7} {96-r*.7}Q{318-r*1.2} 96 {318-r*.7} {96+r*.7}M{318+r*.7} {96-r*.7}Q{318+r*1.2} 96 {318+r*.7} {96+r*.7}', stroke=BLUE, w=7)
    o += E(122, 112, 62, 34, WHITE) + P('M122 112L154 68', w=8) + C(156, 66, 9, GOLD, 5) + P('M122 144v22', w=12)
    return o

@art('power-grid')
def _():
    o = ground('#BBD9B0')
    for x, y in ((30, 252), (112, 274)):
        o += P(f'M{x+26} {y-70}H{x+114}L{x+88} {y}H{x}Z', '#1D4E89') + P(f'M{x+55} {y-70}L{x+29} {y}M{x+84} {y-70}L{x+58} {y}M{x+13} {y-35}H{x+101}', stroke=CYAN, w=3) + P(f'M{x+52} {y}v24', w=9)
    o += box(232, 170, 100, 142, LIGHT, 22) + screen(246, 186, 72, 40, 'sine') + ''.join(R(246, y, 72, 18, GREEN, 3, 4) for y in (240, 264, 288))
    o += P('M96 156L110 62L124 156M92 92H128M84 118H136', stroke=INK, w=7) + P('M128 92Q200 130 270 148M136 118Q200 156 270 148', stroke=NAVY, w=5)
    o += P('M206 44L180 94H204L192 134L238 74H212L228 44Z', GOLD)
    return o

@art('iot-plant')
def _():
    o = ground() + P('M40 312V196L104 154V196L168 154V196L232 154V312Z', '#EDE9FE') + P('M40 196L104 154V196L168 154V196L232 154', stroke=VIOLET, w=14)
    o += windows(60, 220, 4, 42, 28, 28) + door(112, 258, 44, 54) + box(246, 222, 76, 90, VIOLET, 18)
    o += R(258, 240, 52, 52, SCREEN, 4) + ''.join(P(f'M{268+i*16} 240v-10M{268+i*16} 292v10', stroke=GOLD, w=5) for i in range(3))
    hub = (192, 66)
    for x, y, col in ((74, 100, TEAL), (112, 40, GREEN), (282, 42, AMBER), (316, 118, CORAL), (286, 184, CYAN)):
        o += P(f'M{hub[0]} {hub[1]}L{x} {y}', stroke=GREY, w=5) + C(x, y, 20, col) + C(x, y, 6, WHITE, 0)
    o += C(*hub, 34, BLUE) + P('M176 62q16-16 32 0M184 74q8-8 16 0', stroke=WHITE, w=7) + C(192, 82, 4, WHITE, 0)
    return o

@art('sensor-foundry')
def _():
    o = ground() + box(50, 200, 252, 112, TEAL, 30) + windows(70, 222, 5, 46, 30, 26) + door(158, 260, 40, 52)
    o += P('M70 200Q70 82 176 82T282 200Z', LIGHT) + P('M100 190Q104 114 168 100', stroke=WHITE, w=12) + R(70, 188, 212, 20, NAVY, 4)
    o += R(142, 116, 68, 68, PCB, 6) + R(158, 132, 36, 36, GOLD, 4, 5) + C(176, 150, 9, SCREEN, 0)
    o += ''.join(P(f'M{142+i*22+12} 116v-14M{142+i*22+12} 184v4', stroke=GOLD, w=6) for i in range(3))
    for r, col in ((30, CYAN), (52, BLUE)):
        o += P(f'M{176-r} {76-r*.3}Q176 {76-r*1.1} {176+r} {76-r*.3}', stroke=col, w=8)
    o += R(316, 186, 26, 126, WHITE, 13) + C(329, 304, 20, CORAL) + P('M329 298V214', stroke=CORAL, w=8)
    return o

@art('wafer-fab')
def _():
    o = ground('#C4B5FD') + box(28, 166, 302, 146, WHITE, 34) + R(28, 166, 302, 24, VIOLET, 3)
    for x in (62, 118, 174, 230):
        o += R(x, 122, 40, 30, LIGHT, 4) + P(f'M{x+8} 130h24M{x+8} 140h24', w=4)
    o += R(48, 206, 190, 78, '#FDE9A8', 4) + wafer(96, 260, 34, 11) + E(96, 270, 26, 7, GREY, 4)
    o += R(178, 224, 26, 22, WHITE, 9, 5) + P('M170 284v-22q0-18 21-18t21 18v22Z', WHITE) + R(182, 230, 18, 8, CYAN, 3, 0)
    o += door(258, 222, 48, 90, TEAL) + C(192, 72, 56, VIOLET) + ''.join(P(f'M{x} {72-h}V{72+h}M{192-h} {x-120}H{192+h}', stroke='#DDD6FE', w=4) for x, h in ((168, 44), (192, 52), (216, 44)))
    o += C(192, 72, 56, 'none')
    return o

if __name__ == '__main__':
    SVG_DIR.mkdir(parents=True, exist_ok=True)
    PNG_DIR.mkdir(parents=True, exist_ok=True)
    for name, body in ART.items():
        svg = SVG_DIR / f'{name}.svg'
        svg.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 384" width="384" height="384"><g transform="translate(4 4) scale(0.98)">{body}</g></svg>\n')
        subprocess.run(['rsvg-convert', str(svg), '-o', str(PNG_DIR / f'{name}.png')], check=True)
    print('wrote', len(ART), 'facilities')
