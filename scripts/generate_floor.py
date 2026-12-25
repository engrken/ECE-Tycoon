#!/usr/bin/env python3
"""Draws the five floor environment bands (1080x270) and the sector-five badge (needs rsvg-convert)."""
import subprocess
import sys

sys.dont_write_bytecode = True
from generate_equipment import (ROOT, INK, NAVY, BLUE, WHITE, GOLD, TEAL, CYAN, GREEN, AMBER, VIOLET, CORAL,
                                GREY, LIGHT, SCREEN, PCB, ART as EQ, P, R, C, E, screen, board, wafer, beacon)

SVG_DIR = ROOT / 'design/bench-to-fab-assets/assets/floor'
PNG_DIR = ROOT / 'assets/floor'

def machine(name, x, s=0.62, y=28):
    """Places one of the equipment illustrations on the floor line."""
    return f'<g transform="translate({x} {y}) scale({s})">{EQ[name]}</g>'
def room(wall, floor, extra=''):
    return (f'<rect width="1080" height="270" fill="{wall}"/>' + extra +
            f'<rect y="226" width="1080" height="44" fill="{floor}"/><path d="M0 226H1080" stroke="{INK}" stroke-width="5"/>')

def repair():
    wall = ''.join(R(x, 24, 200, 86, '#E7C9A0', 8, 4) for x in (40, 440, 840))
    wall += ''.join(P(f'M{x} 44v46M{x+40} 44l20 46M{x+100} 44v30', stroke=GREY, w=9) + C(x+100, 84, 10, 'none', 6) for x in (80, 480, 880))
    o = room('#E5F4EE', '#C9DDD5', wall)
    o += R(20, 214, 1040, 14, '#C28312', 3, 4)
    for name, x in (('bench_01_soldering_iron', 30), ('bench_02_digital_multimeter', 280), ('bench_05_oscilloscope', 560), ('bench_03_hot_air_rework', 820)):
        o += machine(name, x, .56, 20)
    return o
def pcb():
    beams = P('M0 30H1080', stroke=GREY, w=14) + ''.join(P(f'M{x} 0v40', stroke=GREY, w=8) + R(x-40, 40, 80, 16, '#FDE073', 5, 4) for x in (180, 540, 900))
    o = room('#E6F0FB', '#C3D4EA', beams)
    for name, x in (('factory_01_stencil_printer', 40), ('factory_02_pick_and_place', 310), ('factory_03_reflow_oven', 580), ('factory_05_aoi_scanner', 850)):
        o += machine(name, x)
    o += P('M0 236H1080', w=18) + P('M0 236H1080', stroke=GREY, w=8) + ''.join(board(x, 228, 50, 14) for x in (250, 520, 790))
    return o
def rf():
    foam = ''.join(P(f'M{x} 0L{x+30} 44L{x+60} 0Z', '#9C97D9', w=3) for x in range(0, 1080, 60))
    o = room('#ECEBFC', '#D0CDEF', foam)
    for name, x in (('rf_04_spectrum_analyzer', 40), ('rf_05_signal_generator', 310), ('rf_06_emc_chamber', 580), ('rf_03_nanovna_analyzer', 850)):
        o += machine(name, x)
    return o
def iot():
    net = P('M60 46H300L340 76H720L760 46H1020', stroke=TEAL, w=5) + ''.join(C(x, y, 13, c, 4) for x, y, c in ((60,46,GREEN),(340,76,BLUE),(540,76,VIOLET),(720,76,AMBER),(1020,46,GREEN)))
    o = room('#E5F3F2', '#BFDDDA', net)
    for x, col in ((60, BLUE), (330, VIOLET), (600, TEAL), (870, GREEN)):
        o += R(x, 120, 150, 106, LIGHT, 8) + screen(x+16, 134, 118, 50, 'logic') + R(x+52, 194, 46, 32, col, 5) + P(f'M{x+75} 120v-18', w=6) + C(x+75, 98, 9, col, 4)
    o += P('M0 244H1080', w=14) + P('M0 244H1080', stroke=GREY, w=6)
    return o
def fab():
    """Cleanroom: filter ceiling, amber lithography bay, overhead wafer transport, process tools."""
    top = ''.join(R(x, 4, 100, 20, WHITE, 3, 3) + P(f'M{x+10} 14h80', stroke=LIGHT, w=4) for x in range(10, 1070, 108))
    top += R(540, 36, 260, 190, '#FDE9A8', 0, 0) + P('M0 52H1080', w=12) + P('M0 52H1080', stroke=LIGHT, w=5)
    for x in (150, 660, 960):
        top += R(x, 54, 52, 34, VIOLET, 6, 4) + wafer(x+26, 72, 17, 7, '#C4B5FD')
    o = room('#EAEFFC', '#CBD3EC', top)
    for name, x in (('fab_02_spin_coater', 20), ('fab_03_photomask_aligner', 540), ('fab_04_dry_etcher', 280), ('fab_05_probe_station', 800)):
        o += machine(name, x, .54, 36)
    # Operator in a full cleanroom suit carrying a wafer carrier.
    o += R(492, 128, 42, 40, WHITE, 19, 5) + R(501, 140, 24, 14, CYAN, 6, 3) + P('M482 232V182q0-18 31-18t31 18v50Z', WHITE) + R(486, 188, 54, 26, TEAL, 4, 4) + P('M494 194h38M494 204h38', stroke=WHITE, w=3)
    o += ''.join(f'<path d="M{x} 244h70" stroke="#FFFFFF" stroke-width="6"/>' for x in range(30, 1080, 150))
    return o

def fab_badge():
    o = R(10, 10, 236, 236, '#EDE9FE', 52, 9, VIOLET) + wafer(128, 112, 82, 82) + E(128, 112, 82, 82, 'none', 7)
    o += ''.join(R(x, y, 18, 18, GOLD, 2, 3) for x, y in ((104,88),(134,118),(104,118)))
    o += R(54, 196, 148, 26, NAVY, 6) + P('M70 209h60', stroke=CYAN, w=7) + C(180, 209, 6, GREEN, 0)
    return o

def render(svg_path, png_path, w, h, body, view=None):
    svg_path.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view or f"0 0 {w} {h}"}" width="{w}" height="{h}">{body}</svg>\n')
    subprocess.run(['rsvg-convert', str(svg_path), '-o', str(png_path)], check=True)

if __name__ == '__main__':
    SVG_DIR.mkdir(parents=True, exist_ok=True)
    PNG_DIR.mkdir(parents=True, exist_ok=True)
    for i, fn in enumerate((repair, pcb, rf, iot, fab), 1):
        render(SVG_DIR / f'floor_{i}.svg', PNG_DIR / f'floor_{i}.png', 1080, 270, fn())
    badge = 'sector_5_semiconductor_fab'
    render(ROOT / f'design/bench-to-fab-assets/assets/sectors/{badge}.svg', ROOT / f'assets/sectors/{badge}.png', 384, 384, fab_badge(), '0 0 256 256')
