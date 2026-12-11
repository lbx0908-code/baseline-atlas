from array import array
from math import exp, pi, sin
from pathlib import Path
from random import Random
import wave

ROOT = Path(__file__).resolve().parents[1] / "assets"
RATE = 22050

def note(track, start, duration, midi, volume, brass=False):
    first = round(start * RATE)
    frequency = 440 * 2 ** ((midi - 69) / 12)
    for index in range(min(round(duration * RATE), len(track) - first)):
        time = index / RATE
        phase = 2 * pi * frequency * time
        envelope = min(1, time / .018, (duration - time) / .09)
        wavelet = sin(phase) + .27 * sin(2 * phase) + (.21 if brass else .07) * sin(3 * phase)
        track[first + index] += volume * wavelet * envelope * exp(-time * 2)

def claps(track, start, duration, strength):
    rng = Random(406)
    for person in range(31):
        moment = start + rng.uniform(.01, .38)
        while moment < start + duration:
            first = int(moment * RATE)
            gain = strength * rng.uniform(.03, .09) * min(1, (start + duration - moment) / .32)
            previous = 0
            for index in range(min(1800, len(track) - first)):
                time = index / RATE
                noise = rng.uniform(-1, 1)
                envelope = sum(exp(-(time - delay) * 135) for delay in (0, .012, .026) if time >= delay)
                track[first + index] += (noise - previous * .72) * gain * envelope
                previous = noise
            moment += rng.uniform(.22, .43)

def save(name, track):
    samples = array("h", [int(max(-.95, min(.95, value)) * 32767) for value in track])
    with wave.open(str(ROOT / (name + ".wav")), "wb") as stream:
        stream.setparams((1, 2, RATE, len(samples), "NONE", ""))
        stream.writeframes(samples.tobytes())

def compose():
    rng = Random(275)
    for name, pitch, length in (("impact", 388, .14), ("bounce", 174, .105)):
        track = []
        for sample in range(int(RATE * length)):
            time = sample / RATE
            snap = rng.uniform(-1, 1) * exp(-time * 185) * (.49 if name == "impact" else .12)
            body = sin(2 * pi * (pitch * time - 360 * time * time)) * exp(-time * 42)
            strings = sin(2 * pi * pitch * 2.44 * time) * exp(-time * 74)
            track.append((.58 * body + .15 * strings + snap) * min(1, sample / 9))
        save(name, track)
    intro = [0.] * (RATE * 4)
    for step, midi in enumerate((62, 69, 74, 76, 77, 74, 81, 77)):
        start = step * .31
        note(intro, start, .48 if step < 7 else 1.20, midi, .17, True)
        note(intro, start + .135, .45, midi, .032)
    for step, root in enumerate((50, 46, 48, 50)):
        for interval, volume in ((0, .17), (7, .07), (12, .055)):
            note(intro, step * .62, .69, root + interval, volume)
    save("entrance", intro)
    for name, seconds in (("applause", 2.4), ("game", 1.6), ("match", 3.0)):
        track = [0.] * int(RATE * seconds)
        claps(track, 0, seconds - .10, 1.15)
        if name == "match":
            for step, midi in enumerate((69, 74, 78, 81)):
                note(track, .08 + step * .23, .74, midi, .14, True)
        save(name, track)

if __name__ == "__main__":
    compose()
