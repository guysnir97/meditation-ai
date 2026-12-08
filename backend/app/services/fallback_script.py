"""Template script writer used when no Anthropic key is configured.

It keeps the app usable end to end for free. It mirrors the shape Claude returns,
so the rest of the pipeline does not care which one wrote the script.
"""
import re

from .script_types import GeneratedScript, ScriptSegment

KEYWORDS = {
    "sleep": ["sleep", "insomnia", "tired", "night", "bed"],
    "body-scan": ["tension", "pain", "body", "shoulders", "back", "headache", "tight"],
    "loving-kindness": ["lonely", "anger", "angry", "relationship", "forgive", "love", "grief", "sad"],
    "visualization": ["beach", "forest", "ocean", "mountain", "place", "imagine", "photo", "image"],
    "breath": ["anxious", "anxiety", "stress", "panic", "overwhelmed", "nervous", "focus", "work"],
}

TITLES = {
    "breath": "Coming home to the breath",
    "body-scan": "Softening through the body",
    "visualization": "A place of calm",
    "loving-kindness": "Warmth toward yourself",
    "sleep": "Drifting into rest",
    "open-awareness": "Wide open sky",
}

CORE = {
    "breath": [
        "Let your attention rest on the breath, just as it is.",
        "Notice the cool air as you breathe in, and the warmer air as you breathe out.",
        "Breathe in slowly for four, two, three, four.",
        "And out for six, letting the shoulders drop.",
        "If the mind wanders, that is fine. Gently return to the next breath.",
        "Each out-breath is a small letting go.",
    ],
    "body-scan": [
        "Bring your attention to the top of your head, and notice any sensation there.",
        "Let the forehead soften, the jaw unclench, the tongue rest.",
        "Move down to the shoulders. Breathe into them, and let them sink.",
        "Notice your chest and belly rising and falling.",
        "Bring awareness to your hips, your legs, all the way down to your feet.",
        "Wherever you find tightness, breathe into it, and let it be held with kindness.",
    ],
    "visualization": [
        "Imagine a place where you feel completely safe and at ease.",
        "Notice the colours there, the light, the temperature of the air.",
        "Hear the sounds of this place, near and far.",
        "Feel the ground beneath you, steady and supportive.",
        "With each breath, let this place become a little more real.",
        "Know that you can return here whenever you need.",
    ],
    "loving-kindness": [
        "Place a hand on your heart if that feels right.",
        "Silently offer yourself these words. May I be safe. May I be at ease.",
        "May I be kind to myself in this moment.",
        "Now picture someone you care about, and offer them the same wish.",
        "May you be safe. May you be at ease.",
        "Let the warmth widen, to everyone who feels what you are feeling today.",
    ],
    "sleep": [
        "Let your body grow heavy against the bed.",
        "There is nothing left to do today. Everything can wait until morning.",
        "Breathe out slowly, as if sighing the day away.",
        "Feel your arms heavy and warm, your legs heavy and warm.",
        "Let thoughts drift by like slow clouds, without following them.",
        "Sinking deeper, softer, with every breath.",
    ],
    "open-awareness": [
        "Let your attention widen, like the sky.",
        "Sounds come and go. Thoughts come and go. You are the space they pass through.",
        "There is no need to hold anything.",
        "Simply notice what is here, moment by moment.",
        "Rest as awareness itself.",
        "Open, calm, and present.",
    ],
}


def pick_technique(text: str, requested: str, liked: list[str], disliked: list[str]) -> str:
    if requested != "auto":
        return requested
    lower = text.lower()
    scores = {t: sum(lower.count(k) for k in words) for t, words in KEYWORDS.items()}
    best = max(scores, key=scores.get)
    if scores[best] == 0:
        best = next((t for t in liked if t in CORE), "breath")
    if best in disliked:
        best = next((t for t in CORE if t not in disliked), "breath")
    return best


def _short_reflection(text: str) -> str:
    sentence = re.split(r"(?<=[.!?])\s+", text.strip())[0] if text.strip() else ""
    sentence = sentence[:180].rstrip(" .")
    if not sentence:
        return ""
    return f"You shared that {sentence[0].lower() + sentence[1:]}. Whatever brought you here, it is welcome."


def write_fallback_script(
    text: str, requested: str, length_min: int, name: str, liked: list[str], disliked: list[str]
) -> GeneratedScript:
    technique = pick_technique(text, requested, liked, disliked)
    target = length_min * 60
    words_per_sec = 2.2

    opening = [
        f"Welcome{', ' + name if name else ''}. Find a comfortable position, sitting or lying down.",
        "Gently close your eyes, or let your gaze soften toward the floor.",
        "Take a deep breath in, and a long slow breath out.",
    ]
    reflection = _short_reflection(text)
    if reflection:
        opening.append(reflection)
    closing = [
        "Slowly begin to bring your awareness back to the room.",
        "Wiggle your fingers and toes, and take one more full breath.",
        "When you are ready, open your eyes, carrying this calm with you.",
    ]
    core = CORE[technique]
    lines = opening + core + core[1:4] + closing
    speech = sum(len(line.split()) / words_per_sec for line in lines)
    pause_total = max(target - speech, len(lines) * 2)
    weights = [1] * len(opening) + [3] * (len(lines) - len(opening) - len(closing)) + [1] * len(closing)
    unit = pause_total / sum(weights)
    segments = [ScriptSegment(text=line, pause_sec=round(min(unit * w, 90), 1)) for line, w in zip(lines, weights)]
    segments[-1].pause_sec = 3
    return GeneratedScript(
        title=TITLES[technique],
        summary=f"A {length_min}-minute {technique.replace('-', ' ')} meditation.",
        why_for_you="Written from what you shared and your profile. Add an Anthropic API key for fully personal scripts.",
        technique=technique,
        segments=segments,
    )
