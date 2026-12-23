#!/usr/bin/env python3
"""Generate deterministic, self-contained WAV audio for Bench to Fab: ECE Tycoon.

Uses only Python's standard library. Run with:
    python scripts/generate_audio.py
"""
from array import array
import math
import os
import sys
import wave

RATE = 22050
OUT = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "audio")

# Each tone: frequency, amplitude, start seconds, duration seconds,
# optional glide-to frequency, decay factor, rich harmonics flag.
SOUNDS = {
    "ui_tap.wav": (35, [(1450,.8,0,.035,None,1.6,False)]),
    "ui_tab.wav": (45, [(1850,.8,0,.045,None,1.4,False)]),
    "ui_modal_open.wav": (110, [(390,.8,0,.11,880,.35,True)]),
    "ui_modal_close.wav": (100, [(820,.8,0,.10,360,.4,True)]),
    "coin_pop.wav": (90, [(660,.75,0,.09,None,.75,True),(990,.3,.018,.062,None,1.2,False)]),
    "upgrade_buy.wav": (140, [(523,.6,0,.12,None,.3,False),(784,.6,.045,.09,None,.4,False),(1047,.5,.09,.05,None,.5,False)]),
    "station_boost_tap.wav": (80, [(990,.8,0,.08,None,.9,False),(1320,.22,.018,.055,None,1,False)]),
    "batch_dispatch.wav": (260, [(180,.6,0,.24,420,.35,True),(880,.28,.16,.10,620,.8,False)]),
    "error_soft.wav": (110, [(150,.8,0,.055,None,.2,False),(125,.75,.055,.05,None,.2,False)]),
    "facility_unlock.wav": (450, [(392,.5,0,.39,None,.4,False),(494,.5,.1,.35,None,.4,False),(659,.55,.2,.25,None,.4,False),(784,.35,.3,.14,None,.5,False)]),
    "task_claim.wav": (280, [(587,.55,0,.19,None,.3,False),(784,.55,.1,.18,None,.4,False),(1175,.2,.18,.1,None,1,False)]),
    "gacha_open.wav": (550, [(180,.6,0,.48,1100,.15,True),(1400,.4,.46,.09,None,1,False),(660,.25,.49,.06,None,1,False)]),
    "gacha_reveal_common.wav": (220, [(660,.8,0,.20,None,.3,True)]),
    "gacha_reveal_rare.wav": (320, [(587,.7,0,.27,None,.3,False),(880,.65,.09,.23,None,.4,False)]),
    "gacha_reveal_epic.wav": (420, [(523,.55,0,.38,None,.25,False),(659,.55,.04,.36,None,.25,False),(784,.55,.08,.32,None,.3,False),(1047,.24,.12,.28,None,.45,False)]),
    "gacha_reveal_legendary.wav": (600, [(440,.5,0,.54,None,.15,False),(554,.5,.08,.5,None,.18,False),(659,.5,.16,.43,None,.2,False),(880,.55,.25,.34,None,.25,False),(1320,.25,.37,.22,None,.35,False)]),
    "level_up.wav": (650, [(392,.45,0,.6,None,.16,False),(494,.45,.08,.55,None,.17,False),(587,.45,.16,.48,None,.19,False),(659,.45,.24,.41,None,.2,False),(784,.5,.32,.34,None,.23,False),(988,.5,.4,.27,None,.3,False)]),
    "tape_out.wav": (900, [(55,.7,0,.9,110,.05,True),(220,.5,.12,.72,440,.15,True),(880,.24,.45,.4,1320,.5,False)]),
}


def write_wav(path, samples):
    if sys.byteorder != "little":
        samples.byteswap()
    with wave.open(path, "wb") as stream:
        stream.setnchannels(1)
        stream.setsampwidth(2)
        stream.setframerate(RATE)
        stream.writeframes(samples.tobytes())


def generate_sfx(name, definition):
    duration_ms, tones = definition
    count = math.ceil(RATE * duration_ms / 1000)
    floats = [0.0] * count
    for i in range(count):
        t = i / RATE
        sample = 0.0
        for freq, amp, start, duration, glide, decay, rich in tones:
            age = t - start
            if age < 0 or age > duration:
                continue
            progress = age / duration
            attack = min(1.0, age / .004)
            release = min(1.0, (duration - age) / .007)
            envelope = attack * release * math.exp(-progress * decay)
            hz = freq + ((glide - freq) * progress if glide is not None else 0.0)
            phase = 2 * math.pi * hz * age
            tone = math.sin(phase)
            if rich:
                tone += .16 * math.sin(phase * 2) + .05 * math.sin(phase * 3)
            sample += amp * tone * envelope
        floats[i] = sample
    peak = max((abs(value) for value in floats), default=0.0)
    scale = .44 / peak if peak else 1.0
    pcm = array("h", (max(-32768, min(32767, round(value * scale * 32767))) for value in floats))
    write_wav(os.path.join(OUT, name), pcm)


CHORDS = (
    (146.83,185.00,220.00,277.18,329.63),  # Dmaj9
    (110.00,138.59,164.81,207.65,246.94),  # Amaj9
    (123.47,146.83,185.00,220.00,277.18),  # Bm9
    (98.00,123.47,146.83,185.00,220.00),   # Gmaj9
    (73.42,110.00,146.83,185.00,220.00),   # D/F#
    (130.81,164.81,196.00,246.94,293.66),  # Cmaj9 colour
)


def chord_sample(chord_index, t, bar_seconds):
    chord = CHORDS[chord_index % len(CHORDS)]
    sample = 0.0
    pluck = .82 + .18 * math.exp(-((t % bar_seconds) / .9))
    for index, frequency in enumerate(chord):
        phase = 2 * math.pi * frequency * t + (index % 2) * .31
        vibrato = 1 + .0015 * math.sin(2 * math.pi * .18 * t + index)
        sample += .020 * math.sin(phase * vibrato) * pluck
        sample += .0045 * math.sin(phase * 2.01) * math.exp(-((t % bar_seconds) / 1.3))
    return sample


def generate_bgm():
    seconds = 48
    count = RATE * seconds
    bar_seconds = 4 * 60 / 90
    transition = .38
    floats = array("f", [0.0]) * count
    for i in range(count):
        t = i / RATE
        bar = int(t / bar_seconds)
        position = t - bar * bar_seconds
        current = bar % 18
        previous = (current + 17) % 18
        following = (current + 1) % 18
        if position < transition:
            progress = position / transition
            sample = chord_sample(previous, t, bar_seconds) * math.cos(progress * math.pi / 2)
            sample += chord_sample(current, t, bar_seconds) * math.sin(progress * math.pi / 2)
        elif position > bar_seconds - transition:
            progress = (position - (bar_seconds - transition)) / transition
            sample = chord_sample(current, t, bar_seconds) * math.cos(progress * math.pi / 2)
            sample += chord_sample(following, t, bar_seconds) * math.sin(progress * math.pi / 2)
        else:
            sample = chord_sample(current, t, bar_seconds)
        slow = .88 + .08 * math.sin(2 * math.pi * t / 12) + .04 * math.sin(2 * math.pi * t / 19.2)
        floats[i] = sample * slow

    # Equal-power 1.2s wrap crossfade so looping does not click.
    crossfade = int(RATE * 1.2)
    for i in range(crossfade):
        progress = i / (crossfade - 1)
        floats[i] = floats[count-crossfade+i] * math.cos(progress * math.pi / 2) + floats[i] * math.sin(progress * math.pi / 2)

    peak = max(abs(value) for value in floats)
    scale = .35 / peak if peak else 1.0
    pcm = array("h", (max(-32768, min(32767, round(value * scale * 32767))) for value in floats))
    write_wav(os.path.join(OUT, "bgm_lab_loop.wav"), pcm)


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, definition in SOUNDS.items():
        generate_sfx(name, definition)
    generate_bgm()
    total = sum(os.path.getsize(os.path.join(OUT, name)) for name in os.listdir(OUT) if name.endswith(".wav"))
    print(f"Generated {len(SOUNDS)+1} WAV files at {OUT}")
    print(f"Audio folder size: {total:,} bytes ({total / 1024 / 1024:.2f} MiB)")


if __name__ == "__main__":
    main()
