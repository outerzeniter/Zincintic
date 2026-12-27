"""Makes every sound in the game from scratch: python3 scripts/make_sounds.py

Nothing here is a recording, so there is no license to keep track of. Needs numpy. To use a sound of
your own instead, replace its file in assets/sounds and leave the name as it is.
"""

import wave
from pathlib import Path

import numpy as np

RATE = 22050
OUT = Path(__file__).parent.parent / "assets" / "sounds"
random = np.random.default_rng(7)


def time(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def save(name, sound, peak=0.8):
    sound = sound / np.max(np.abs(sound)) * peak
    with wave.open(str(OUT / f"{name}.wav"), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((sound * 32767).astype("<i2").tobytes())


# Short sounds

def fade(t, attack, decay):
    """Rises quickly, dies away, and is silent at the very end so it never clicks."""
    rise = np.minimum(1, t / attack)
    end = np.minimum(1, (t[-1] - t) / 0.01)
    return rise * np.exp(-t / decay) * end


def pluck(t, pitch, decay=0.09, start=0.0, bright=0.35):
    """A soft, round, bell-like note."""
    s = np.clip(t - start, 0, None)
    tone = np.sin(2 * np.pi * pitch * s) + bright * np.exp(-s / (decay / 3)) * np.sin(2 * np.pi * pitch * 2.76 * s)
    return np.where(t >= start, tone * np.minimum(1, s / 0.002) * np.exp(-s / decay), 0)


def sweep(t, low, high, shape=1.0):
    """A tone that glides from one pitch to another."""
    pitch = low + (high - low) * (t / t[-1]) ** shape
    return np.sin(2 * np.pi * np.cumsum(pitch) / RATE)


def noise(t, low, high):
    """Air between two pitches."""
    spectrum = np.fft.rfft(random.normal(size=len(t)))
    pitch = np.fft.rfftfreq(len(t), 1 / RATE)
    spectrum *= np.exp(-((np.log(np.maximum(pitch, 1)) - np.log(np.sqrt(low * high))) / np.log(high / low) * 2) ** 2)
    air = np.fft.irfft(spectrum, len(t))
    return air / np.max(np.abs(air))


def room(sound, size=0.12, wet=0.25):
    """A small echoing space around a sound."""
    tail = time(size * 5)
    echo = random.normal(size=len(tail)) * np.exp(-tail / size)
    echo = np.convolve(echo, np.ones(12) / 12, "same")
    both = np.convolve(sound, echo)
    dry = np.concatenate([sound, np.zeros(len(both) - len(sound))])
    mixed = dry + wet * both / np.max(np.abs(both)) * np.max(np.abs(sound))
    return mixed * np.minimum(1, np.arange(len(mixed))[::-1] / (0.02 * RATE))


def make_buttons():
    t = time(0.16)
    thock = sweep(t, 210, 120) * fade(t, 0.002, 0.022)
    # A low knock you feel, with a small bright note on top.
    save("tap", room(thock + 0.35 * pluck(t, 880, 0.035), 0.03, 0.12), 0.6)
    save("soft", room(0.7 * thock + 0.25 * pluck(t, 587, 0.03), 0.03, 0.12), 0.45)
    save("toggle", room(pluck(t, 740, 0.03) + 0.8 * pluck(t, 1109, 0.04, 0.045) + 0.5 * thock, 0.03, 0.12), 0.45)
    t = time(0.4)
    knock = sweep(t, 190, 95) * fade(t, 0.002, 0.04)
    save("confirm", room(knock + 0.5 * pluck(t, 587, 0.09) + 0.5 * pluck(t, 880, 0.14, 0.06), 0.06, 0.25), 0.65)
    save("tab", room(0.5 * pluck(t, 659, 0.05) + 0.4 * noise(t, 2000, 6000) * fade(t, 0.002, 0.012), 0.03, 0.15), 0.4)
    swish = noise(t, 900, 4000)
    save("open", swish * np.sin(np.pi * t / t[-1]) ** 2 * 0.5 + 0.5 * pluck(t, 440, 0.12) + 0.4 * pluck(t, 659, 0.12, 0.07), 0.4)
    save("close", swish * np.sin(np.pi * t / t[-1]) ** 2 * 0.5 + 0.5 * pluck(t, 659, 0.1) + 0.4 * pluck(t, 440, 0.12, 0.07), 0.4)


def make_fights():
    t = time(0.35)
    save("step", sweep(t, 150, 70) * fade(t, 0.002, 0.03) + 0.25 * noise(t, 500, 2500) * fade(t, 0.004, 0.02), 0.45)
    save("slash", noise(t, 2500, 8000) * fade(t, 0.03, 0.05) + 0.3 * sweep(t, 1500, 400) * fade(t, 0.01, 0.05), 0.5)
    save("bolt", room(sweep(t, 1500, 220, 0.4) * fade(t, 0.002, 0.06), 0.05), 0.5)
    t = time(0.5)
    save("smash", room(sweep(t, 160, 45, 0.5) * fade(t, 0.002, 0.11) + 0.4 * noise(t, 150, 1200) * fade(t, 0.002, 0.05), 0.08), 0.75)
    save("fire", noise(t, 250, 2200) * fade(t, 0.05, 0.14) * (1 + 0.4 * np.sin(2 * np.pi * 23 * t)), 0.55)
    save("frost", room(sum(pluck(t, p, 0.09, s) for p, s in ((1568, 0), (2093, 0.05), (2637, 0.1), (3136, 0.15))), 0.15, 0.4), 0.4)
    bubble = sum(sweep(t, 220 + 60 * i, 620 + 90 * i, 2) * np.exp(-((t - 0.06 - 0.09 * i) / 0.025) ** 2) for i in range(4))
    save("toxin", room(bubble, 0.06), 0.5)
    crackle = np.sign(np.sin(2 * np.pi * 95 * t)) * (random.random(len(t)) > 0.4)
    save("spark", np.convolve(crackle, np.ones(5) / 5, "same") * fade(t, 0.002, 0.08) + 0.4 * sweep(t, 2600, 900) * fade(t, 0.002, 0.04), 0.4)
    save("void", room(sweep(t, 90, 180) * np.sin(np.pi * t / t[-1]) + 0.4 * sweep(t, 400, 130) * np.sin(np.pi * t / t[-1]) ** 2, 0.2, 0.5), 0.55)
    save("shield", room(pluck(t, 392, 0.13) + 0.6 * pluck(t, 588, 0.13) + 0.3 * noise(t, 800, 3000) * fade(t, 0.002, 0.02), 0.1, 0.3), 0.5)
    t = time(0.7)
    save("heal", room(sum(pluck(t, p, 0.16, i * 0.07, 0.15) for i, p in enumerate((523, 659, 784))), 0.18, 0.4), 0.45)
    save("boost", room(sweep(t, 220, 660) * np.sin(np.pi * t / t[-1]) ** 2 * 0.6 + 0.5 * pluck(t, 880, 0.14, 0.35), 0.1), 0.45)
    save("shell", room(sweep(t, 900, 60, 0.6) * fade(t, 0.02, 0.2) + noise(t, 80, 700) * fade(np.clip(t - 0.18, 0, None), 0.01, 0.12), 0.12), 0.7)


def chord(pitches, seconds=1.6, gap=0.11, decay=0.4):
    t = time(seconds)
    return room(sum(pluck(t, p, decay, i * gap, 0.2) for i, p in enumerate(pitches)), 0.3, 0.45)


def make_moments():
    save("win", chord((392, 494, 587, 784)), 0.55)
    save("lose", chord((392, 349, 294, 220), gap=0.17), 0.45)
    save("charged", chord((294, 440, 587, 740, 880), seconds=2.2, gap=0.14, decay=0.6), 0.6)
    save("upgrade", chord((440, 554, 659, 880), seconds=1.1, gap=0.06, decay=0.2), 0.5)
    t = time(2.4)
    drone = sum(np.sin(2 * np.pi * p * t) / (i + 1) for i, p in enumerate((110, 165, 220, 233)))
    save("boss", room(drone * np.sin(np.pi * t / t[-1]) ** 1.5 + 0.6 * sweep(t, 90, 40) * fade(t, 0.004, 0.3), 0.4, 0.4), 0.75)
    t = time(1.5)
    hum = sweep(t, 55, 220, 0.6) * np.minimum(1, t / 0.25) * np.exp(-np.clip(t - 0.5, 0, None) / 0.25) * np.minimum(1, (t[-1] - t) / 0.02)
    save("boot", room(0.6 * hum + sum(pluck(t, p, 0.5, 0.45 + i * 0.05, 0.2) for i, p in enumerate((294, 440, 587))), 0.3, 0.45), 0.5)
    # Walking up to the door: a heartbeat that gets faster, under a rising hum.
    t = time(7)
    rise = (t / t[-1]) ** 2
    walk = 0.35 * rise * (sweep(t, 73, 147, 1.5) + 0.6 * sweep(t, 110, 220, 1.5)) + 0.25 * rise * noise(t, 300, 2200)
    beat, gap = 0.3, 0.95
    while beat < 6.6:
        for late, level in ((0, 1), (0.16, 0.6)):
            s = np.clip(t - beat - late, 0, None)
            walk += np.where(s > 0, level * (0.5 + rise) * np.sin(2 * np.pi * (52 + 30 * np.exp(-s / 0.03)) * s) * np.exp(-s / 0.09), 0)
        beat += gap
        gap = max(0.42, gap * 0.9)
    save("ready", room(walk * np.minimum(1, (t[-1] - t) / 0.25), 0.15, 0.3), 0.6)


# Background loops. Every wave fits a whole number of times and echoes wrap around, so the end runs
# into the start without a gap.

LOOP = 24


def make_loop(name, chords, sparkle, air, seed):
    """Slow chords that melt into each other, a little air, and a few far-away notes."""
    global random
    random = np.random.default_rng(seed)
    t = time(LOOP)
    whole = lambda pitch: round(pitch * LOOP) / LOOP
    sound = np.zeros(len(t))
    share = LOOP / len(chords)
    for index, pitches in enumerate(chords):
        away = (t - (index + 0.5) * share + LOOP / 2) % LOOP - LOOP / 2
        level = np.cos(np.clip(away / share, -1, 1) * np.pi / 2) ** 2
        for pitch in pitches:
            # Two waves that are slightly apart drift in and out.
            for off in (0, 1 / LOOP, -2 / LOOP):
                sound += level * np.sin(2 * np.pi * (whole(pitch) + off) * t + random.random() * 6) / len(pitches) / 3
                sound += 0.12 * level * np.sin(2 * np.pi * (whole(pitch) * 2 + off) * t) / len(pitches) / 3
    breath = 0.6 + 0.4 * np.sin(2 * np.pi * 3 * t / LOOP)
    sound += air * noise(t, 250, 1400) * breath
    for _ in range(9):
        note = pluck(time(3), random.choice(sparkle), 0.7, 0, 0.1) * random.uniform(0.04, 0.1)
        at = random.integers(len(t))
        sound[(at + np.arange(len(note))) % len(t)] += note
    save(f"loop-{name}", soften(sound, 0.9, 0.5), 0.5)


def soften(sound, size, wet):
    """A large room whose echo wraps around, without the sharp top, for sound that stays in the background."""
    tail = np.zeros(len(sound))
    long = time(size * 10 / 3)
    tail[: len(long)] = random.normal(size=len(long)) * np.exp(-long / size)
    echo = np.fft.irfft(np.fft.rfft(sound) * np.fft.rfft(tail), len(sound))
    spectrum = np.fft.rfft(sound + wet * echo / np.max(np.abs(echo)))
    spectrum /= 1 + (np.fft.rfftfreq(len(sound), 1 / RATE) / 1800) ** 2
    return np.fft.irfft(spectrum, len(sound))


def make_loops():
    make_loop("starter", ((110, 165, 220, 277), (98, 147, 220, 247), (123, 185, 247, 294), (110, 165, 208, 247)), (659, 880, 988, 1109), 0.05, 1)
    make_loop("coolant", ((98, 147, 196, 294), (87, 131, 220, 262), (98, 147, 233, 294), (117, 175, 233, 349)), (784, 1175, 1568, 1760), 0.14, 2)
    make_loop("garden", ((87, 131, 175, 220), (98, 147, 196, 247), (110, 165, 196, 262), (87, 131, 196, 220)), (523, 659, 784, 1047), 0.09, 3)
    make_loop("dark", ((73, 110, 147, 175), (69, 104, 139, 208), (73, 110, 165, 220), (65, 98, 131, 196)), (440, 587, 698, 880), 0.07, 4)
    make_loop("boss", ((55, 82, 110, 131), (55, 87, 110, 139), (52, 78, 104, 131), (55, 82, 123, 147)), (330, 440, 466), 0.1, 5)


# Music for the menus. It wraps around like the loops above.

NOTES = {name: step for step, name in enumerate(("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"))}


def pitch_of(note):
    """The pitch of a note such as F#4."""
    return 440 * 2 ** ((NOTES[note[:-1]] + 12 * (int(note[-1]) - 4) - 9) / 12)


def add(sound, at, note):
    """Adds a note that starts at a second, and runs into the start of the loop if it has to."""
    spots = (int(at * RATE) + np.arange(len(note))) % len(sound)
    sound[spots] += note


def pad(note, seconds, level):
    """A slow, warm swell that overlaps with the next one."""
    t = time(seconds * 1.6)
    swell = np.sin(np.pi * t / t[-1]) ** 1.5
    pitch = pitch_of(note)
    voices = sum(np.sin(2 * np.pi * pitch * (1 + off) * t + random.random() * 6) for off in (-0.0025, 0, 0.003))
    return level * swell * (voices / 3 + 0.15 * np.sin(2 * np.pi * pitch * 2 * t))


def bell(note, seconds, level):
    """A felt piano, more or less: soft at the start and long at the end."""
    t = time(seconds)
    pitch = pitch_of(note)
    tone = sum(np.sin(2 * np.pi * pitch * n * t) * np.exp(-t * n / (seconds * 0.3)) / n**2.2 for n in (1, 2, 3))
    return level * tone * np.minimum(1, t / 0.012) * np.minimum(1, (t[-1] - t) / 0.1)


def make_music(name, beat, chords, melody, broken, seed, ticks=0.0):
    """Eight beats for each chord. `melody` is a list of (beat, note), and `broken` the beats on which
    the notes of a chord are played one by one."""
    global random
    random = np.random.default_rng(seed)
    bar = 8 * beat
    sound = np.zeros(int(RATE * bar * len(chords)))
    for index, notes in enumerate(chords):
        at = index * bar
        notes = notes.split()
        add(sound, at - 0.3 * bar, pad(notes[0], bar, 0.34))
        for note in notes[1:]:
            add(sound, at - 0.3 * bar, pad(note, bar, 0.13))
        for turn, when in enumerate(broken):
            note = notes[1:][turn % (len(notes) - 1)]
            add(sound, at + when * beat, bell(note, 2.6, random.uniform(0.08, 0.12)))
        for step in range(16 if ticks else 0):
            t = time(0.05)
            add(sound, at + step * beat / 2, ticks * (1 if step % 4 else 1.8) * noise(t, 1800, 5000) * fade(t, 0.001, 0.008))
    for when, note in melody:
        add(sound, when * beat, bell(note, 4, random.uniform(0.2, 0.25)))
        # Answers from far away.
        add(sound, (when + 1.5) * beat, bell(note, 3, 0.06))
    save(f"music-{name}", soften(sound, 1.3, 0.4), 0.55)


def make_songs():
    # Circuit and Missions: slow and open.
    make_music(
        "menu", 0.8,
        ("D2 A3 D4 F#4 E4", "B1 F#3 D4 A4 C#4", "G1 G3 B3 F#4 A4", "A1 E3 B3 D4 E4", "F#1 A3 C#4 E4 A4", "G1 D3 B3 F#4 A4", "E2 G3 B3 D4 F#4", "A1 E3 A3 C#4 E4"),
        ((0, "F#5"), (3, "E5"), (4, "A5"), (10, "D5"), (12, "F#5"), (16, "B5"), (19, "A5"), (20, "F#5"), (26, "E5"), (28, "D5"),
         (32, "C#5"), (35, "E5"), (36, "A5"), (42, "F#5"), (44, "B5"), (48, "A5"), (51, "G5"), (52, "F#5"), (58, "E5"), (60, "C#5")),
        (1, 2.5, 5, 6.5), 11,
    )
    # Gear and Codex: a little busier, with a quiet clockwork.
    make_music(
        "workshop", 0.68,
        ("E2 B3 E4 G4 D4", "C2 G3 E4 B4 D4", "A1 A3 C4 G4 E4", "D2 A3 F#4 C4 E4", "G1 B3 D4 A4 F#4", "C2 G3 B3 E4 D4", "A1 E3 C4 B4 G4", "B1 F#3 A3 D4 E4"),
        ((2, "B5"), (6, "G5"), (13, "E5"), (18, "C5"), (20, "E5"), (22, "G5"), (29, "F#5"), (34, "D5"), (38, "A5"), (45, "G5"), (50, "E5"), (53, "B5"), (60, "F#5")),
        (0, 1, 2, 3, 4, 5, 6, 7), 12, ticks=0.045,
    )
    # After a fight: warm and restful.
    make_music(
        "rest", 0.85,
        ("G1 D3 B3 D4 A4", "C2 G3 E4 B3 D4", "E2 B3 G4 D4 F#4", "D2 A3 F#4 E4 A4"),
        ((0, "D5"), (1, "G5"), (2, "B5"), (9, "A5"), (12, "G5"), (17, "F#5"), (20, "D5"), (25, "E5"), (28, "A5")),
        (0, 1.5, 3, 4.5, 6), 13,
    )


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    make_buttons()
    make_fights()
    make_moments()
    make_loops()
    make_songs()
