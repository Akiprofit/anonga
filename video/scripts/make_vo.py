"""Generate the promo voiceover with Edge neural voices and measure each line."""

import asyncio
import json
import os
import subprocess
import sys

from mutagen.mp3 import MP3

OUT = r"C:\AnoNga\video\public\audio\vo"

LINES = [
    # id, voice, rate, pitch, text
    ("line1", "en-PH-JamesNeural", "-8%", "-2Hz",
     "Some questions are hard to ask out loud."),
    ("line2", "en-PH-JamesNeural", "-6%", "-2Hz",
     "So we made AnoNga. A deck for every conversation."),
    ("line3", "en-PH-JamesNeural", "-4%", "-2Hz",
     "Three hundred and two questions, in English and Taglish. For quiet nights, couples, and friends."),
    ("line4", "en-PH-JamesNeural", "-4%", "-2Hz",
     "Or make your own. Pick a theme, a focus, and a size. Even Would You Rather."),
    ("line5", "en-PH-JamesNeural", "-4%", "-2Hz",
     "Flip to Taglish."),
    ("line5tl", "fil-PH-BlessicaNeural", "-4%", "+0Hz",
     "Mas gusto mo bang magmaneho ng jeep nang isang araw, o ng tricycle nang isang linggo?"),
    ("line6", "en-PH-JamesNeural", "-4%", "-2Hz",
     "Every card, in both languages."),
    ("line7", "en-PH-JamesNeural", "-4%", "-2Hz",
     "Preview. Regenerate. Save the ones you love."),
    ("line8", "en-PH-JamesNeural", "-4%", "-2Hz",
     "No account. No ads. No tracking. All on your phone."),
    ("line9", "en-PH-JamesNeural", "+2%", "-2Hz",
     "AnoNga. Free on Android. Download it today."),
]


async def synth(line_id, voice, rate, pitch, text):
    import edge_tts

    path = os.path.join(OUT, f"{line_id}.mp3")
    communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    await communicate.save(path)
    return path


async def main():
    os.makedirs(OUT, exist_ok=True)
    durations = {}
    for line_id, voice, rate, pitch, text in LINES:
        path = await synth(line_id, voice, rate, pitch, text)
        audio = MP3(path)
        durations[line_id] = round(float(audio.info.length), 3)
        durations[f"{line_id}_text"] = text
        print(f"{line_id:8s} {audio.info.length:6.2f}s  {text}")
    with open(os.path.join(OUT, "lines.json"), "w", encoding="utf-8") as f:
        json.dump(durations, f, ensure_ascii=False, indent=2)
    total = sum(v for k, v in durations.items() if not k.endswith("_text"))
    print(f"total speech: {total:.2f}s")


asyncio.run(main())
