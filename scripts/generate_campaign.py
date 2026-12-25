#!/usr/bin/env python3
"""Draws the Philippines campaign banner (1080x360, no flag, no text; needs rsvg-convert)."""
import subprocess
import sys

sys.dont_write_bytecode = True
from generate_equipment import ROOT, INK, NAVY, BLUE, WHITE, GOLD, TEAL, CYAN, GREEN, AMBER, VIOLET, CORAL, GREY, LIGHT, PCB, P, R, C, E, wafer

def palm(x, y, s=1.0):
    o = P('M0 0Q-6 -50 10 -96', stroke=INK, w=20) + P('M0 0Q-6 -50 10 -96', stroke='#A0703A', w=10)
    for d in ('Q-30 -30 -62 4Q-24 -10 0 0', 'Q-18 -44 -56 -36Q-20 -28 0 0', 'Q30 -34 64 -2Q26 -12 0 0', 'Q22 -44 58 -40Q20 -28 0 0', 'Q-4 -30 8 -52Q14 -22 0 0'):
        o += P(f'M0 0{d}Z', '#16A34A', w=5).replace('<path ', '<path transform="translate(10 -96)" ')
    return f'<g transform="translate({x} {y}) scale({s})">{o}</g>'

def windows(x, y, n, col=CYAN):
    return ''.join(R(x + i*34, y, 22, 24, col, 3, 4) for i in range(n))

def banner():
    o = '<rect width="1080" height="360" fill="#DCEEFB"/>' + C(930, 74, 42, '#FDE073', 5, GOLD)
    for x, y in ((150, 62), (610, 46)):
        o += f'<g fill="#FFFFFF"><ellipse cx="{x}" cy="{y}" rx="62" ry="20"/><ellipse cx="{x+24}" cy="{y-14}" rx="34" ry="22"/></g>'
    # Symmetrical volcano cone and terraced hills.
    o += P('M20 250L218 92Q232 82 246 92L444 250Z', '#5B7FA6') + P('M214 96Q232 112 250 96', w=6) + ''.join(C(x, y, r, '#FFFFFF', 0) for x, y, r in ((238, 70, 14), (256, 52, 18), (282, 40, 14)))
    o += P('M700 250Q820 116 960 156Q1030 150 1080 180V250Z', '#4ADE80')
    for d in ('M748 220Q860 176 1080 216', 'M790 190Q880 148 1050 184', 'M730 244Q900 210 1080 244'):
        o += P(d, stroke='#15803D', w=8)
    o += P('M0 246H1080V360H0Z', '#38BDF8') + P('M60 244Q540 196 1010 244Q900 300 540 304T60 244Z', '#A7E3A0')
    # Electronics campus: bench workshop, assembly hall with sawtooth roof, cleanroom block.
    o += R(330, 180, 110, 76, '#FDE9C8', 4) + P('M318 182L386 140L454 182Z', CORAL) + R(370, 210, 32, 46, NAVY, 3)
    o += P('M466 262V178L514 148V178L562 148V178L610 148V262Z', WHITE) + P('M466 178L514 148V178L562 148V178L610 148', stroke=BLUE, w=10) + windows(482, 198, 4) + R(522, 232, 32, 30, NAVY, 3)
    o += R(628, 130, 118, 128, WHITE, 6) + R(628, 130, 118, 22, VIOLET, 3) + windows(644, 170, 3, '#FDE9A8') + windows(644, 208, 3, '#FDE9A8') + wafer(687, 112, 26, 18)
    o += P('M778 250L796 126L814 250M786 196H806M790 164H802', stroke=INK, w=7) + C(796, 118, 9, CORAL, 5) + P('M772 96q-18 22 0 44M820 96q18 22 0 44', stroke=BLUE, w=7)
    # Circuit traces linking the campus.
    o += P('M250 262H330M440 272H466M610 274H640L668 262M746 262L780 278H830', stroke=GOLD, w=8) + ''.join(C(x, y, 9, GOLD, 4) for x, y in ((250, 262), (452, 272), (625, 274), (830, 278)))
    o += palm(286, 262) + palm(874, 258, .9) + palm(110, 268, .75)
    # Outrigger boat (bangka) delivering a crate of boards.
    o += P('M128 310Q200 342 300 310L278 334H156Z', AMBER) + P('M160 316L142 346M262 316L286 346', w=7) + P('M112 348H320', stroke=INK, w=13) + P('M112 348H320', stroke='#C28312', w=5)
    o += R(196, 290, 42, 28, PCB, 3, 5) + P('M204 304h26', stroke=GOLD, w=5) + P('M262 312V262L298 300Z', WHITE, w=5)
    for x, y in ((420, 330), (640, 340), (860, 318), (970, 346), (40, 300)):
        o += P(f'M{x} {y}q18-12 36 0t36 0', stroke=WHITE, w=6)
    return o

if __name__ == '__main__':
    svg = ROOT / 'design/bench-to-fab-assets/assets/campaign/campaign_philippines.svg'
    png = ROOT / 'assets/campaign/campaign_philippines.png'
    svg.parent.mkdir(parents=True, exist_ok=True)
    png.parent.mkdir(parents=True, exist_ok=True)
    svg.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 360" width="1080" height="360">{banner()}</svg>\n')
    subprocess.run(['rsvg-convert', str(svg), '-o', str(png)], check=True)
