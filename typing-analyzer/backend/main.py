from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
import statistics
import random

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TypingData(BaseModel):
    delays: List[float]
    backspaces: int
    total_chars: int
    total_time: float


class AdvancedMetrics(BaseModel):
    cls: float
    fci: float
    ri: float
    tv: float


class PersonalityTrait(BaseModel):
    trait_name: str
    score: float
    description: str
    insight: str


class AnalysisResult(BaseModel):
    wpm: float
    avg_delay: float
    pause_count: int
    max_delay: float
    min_delay: float
    delay_std: float
    backspace_ratio: float
    advanced_metrics: AdvancedMetrics
    personality_traits: List[PersonalityTrait]
    insights: List[str]


def compute_advanced_metrics(data: TypingData) -> AdvancedMetrics:
    delays = data.delays
    if not delays:
        return AdvancedMetrics(cls=0, fci=0, ri=0, tv=0)

    avg_delay = statistics.mean(delays)
    delay_std = statistics.stdev(delays) if len(delays) > 1 else 0
    min_delay = min(delays)
    max_delay = max(delays)

    wpm = (
        (data.total_chars / 5) / (data.total_time / 60000) if data.total_time > 0 else 0
    )

    cls_score = (avg_delay / 200) * 50 + (max_delay / 500) * 30 + (min_delay / 100) * 20
    cls_score = max(0, min(100, cls_score))

    fci_score = 100 - (delay_std / avg_delay * 100) if avg_delay > 0 else 0
    fci_score = max(0, min(100, fci_score))

    ri_score = (data.backspaces / data.total_chars * 100) if data.total_chars > 0 else 0
    ri_score = max(0, min(100, ri_score))

    tv_score = (
        (wpm / 120) * 50 + (fci_score / 100) * 30 + ((100 - cls_score) / 100) * 20
    )
    tv_score = max(0, min(100, tv_score))

    return AdvancedMetrics(
        cls=round(cls_score, 2),
        fci=round(fci_score, 2),
        ri=round(ri_score, 2),
        tv=round(tv_score, 2),
    )


def compute_personality_traits(metrics: AdvancedMetrics) -> List[PersonalityTrait]:
    traits = []

    introverted_introverts = [
        "You tend to think before acting, preferring careful consideration over impulsive responses.",
        "Your measured approach suggests you value accuracy over speed in communication.",
        "You demonstrate thoughtful deliberation in your typing patterns.",
    ]
    extroverted_introverts = [
        "You balance introspection with quick thinking, adapting your pace to the situation.",
        "Your typing shows moments of rapid flow mixed with deliberate pauses.",
        "You're flexible—sometimes quick, sometimes measured, depending on context.",
    ]
    fast_thinkers = [
        "Your mind moves quickly, and your fingers try to keep pace.",
        "You demonstrate rapid cognitive processing with minimal hesitation.",
        "Your typing reflects a fast-moving mind that thinks on its feet.",
    ]

    if metrics.cls < 33:
        trait = "Reflective Thinker"
        score = 100 - metrics.cls
        insight = random.choice(introverted_introverts)
    elif metrics.cls < 66:
        trait = "Adaptive Processor"
        score = 50 + (50 - abs(50 - metrics.cls))
        insight = random.choice(extroverted_introverts)
    else:
        trait = "Rapid Processor"
        score = metrics.cls
        insight = random.choice(fast_thinkers)

    traits.append(
        PersonalityTrait(
            trait_name=trait,
            score=round(score, 1),
            description="How quickly you process and respond",
            insight=insight,
        )
    )

    if metrics.fci < 40:
        trait = "Expressive Typist"
        score = 100 - metrics.fci
        insight = "Your typing rhythm varies significantly, suggesting a creative, non-linear thought process. You might be someone who expresses ideas as they come, without rigid structure."
    elif metrics.fci < 70:
        trait = "Balanced Typist"
        score = 50 + (metrics.fci - 40) / 30 * 50
        insight = "You maintain a steady rhythm with natural variation. This suggests a structured yet flexible mind that can adapt while staying focused."
    else:
        trait = "Methodical Typist"
        score = metrics.fci
        insight = "Your consistent typing pattern reveals a disciplined, organized mind. You likely prefer planned, systematic approaches to tasks."

    traits.append(
        PersonalityTrait(
            trait_name=trait,
            score=round(score, 1),
            description="Consistency in your typing flow",
            insight=insight,
        )
    )

    if metrics.ri < 2:
        trait = "Confident Typer"
        score = 100 - metrics.ri * 10
        insight = "You type with conviction, rarely looking back. This suggests high confidence in your abilities and a preference for moving forward rather than correcting."
    elif metrics.ri < 8:
        trait = "Careful Editor"
        score = 80 - metrics.ri * 5
        insight = "You balance speed with precision, making modest corrections along the way. This shows attention to detail without sacrificing momentum."
    else:
        trait = "Perfectionist"
        score = max(20, 100 - metrics.ri * 8)
        insight = "You invest significant effort in refining your work. This meticulous approach suggests high standards and a commitment to quality."

    traits.append(
        PersonalityTrait(
            trait_name=trait,
            score=round(score, 1),
            description="How much you revise while typing",
            insight=insight,
        )
    )

    if metrics.tv < 33:
        trait = "Deliberate Communicator"
        score = 100 - metrics.tv
        insight = "You value thoughtful, measured communication. You're likely someone who prefers quality over speed and takes time to formulate your thoughts fully."
    elif metrics.tv < 66:
        trait = "Dynamic Communicator"
        score = 50 + (50 - abs(50 - metrics.tv))
        insight = "You strike a balance between depth and efficiency. Your communication style is adaptable—quick when needed, thorough when it matters."
    else:
        trait = "Dynamic Communicator"
        score = metrics.tv
        insight = "Your communication is energetic and fast-paced. You think on your feet and prefer quick exchanges that keep the conversation moving forward."

    traits.append(
        PersonalityTrait(
            trait_name=trait,
            score=round(score, 1),
            description="Overall communication velocity",
            insight=insight,
        )
    )

    return traits


def generate_overall_insights(
    metrics: AdvancedMetrics, traits: List[PersonalityTrait]
) -> List[str]:
    insights = []

    trait_names = [t.trait_name for t in traits]

    if metrics.fci > 75 and metrics.cls < 40:
        insights.append(
            "You possess a rare combination of consistency and thoughtfulness. People likely see you as reliable and considered in your communications."
        )
    elif metrics.fci < 40 and metrics.tv > 60:
        insights.append(
            "Your typing reveals a creative, spontaneous mind. You probably excel at brainstorming and generating fresh ideas quickly."
        )
    elif metrics.ri > 10:
        insights.append(
            "Your attention to detail is notable. While this means your output is polished, you might benefit from trusting your initial instincts more."
        )
    elif metrics.cls > 70 and metrics.fci > 70:
        insights.append(
            "You demonstrate remarkable cognitive efficiency—fast thinking combined with consistent execution. This is a hallmark of disciplined, capable communicators."
        )
    else:
        combo_scores = [(metrics.cls + metrics.fci + metrics.tv) / 3]
        if combo_scores[0] > 60:
            insights.append(
                "You have a natural typing proficiency that reflects strong cognitive abilities. Your communication style is both efficient and reliable."
            )
        elif combo_scores[0] > 40:
            insights.append(
                "Your typing patterns show a balanced approach to communication. You adapt your style based on the situation, making you versatile."
            )
        else:
            insights.append(
                "You bring a careful, measured approach to communication. Your thoughtful style ensures accuracy and consideration in your messages."
            )

    if metrics.tv > 70:
        insights.append(
            "In high-pressure situations, you're likely to thrive—your quick thinking helps you stay ahead of demands."
        )
    elif metrics.tv < 30:
        insights.append(
            "You excel at complex, detailed work that requires careful analysis. Speed matters less to you than accuracy."
        )

    communication_style = []
    if metrics.cls < 50:
        communication_style.append("deliberate")
    else:
        communication_style.append("spontaneous")

    if metrics.fci > 60:
        communication_style.append("structured")
    else:
        communication_style.append("creative")

    insights.append(
        f"Your overall communication style is {communication_style[0]} and {communication_style[1]}—a unique blend that defines how you engage with others."
    )

    return insights


@app.get("/")
def root():
    return {"message": "Typing Personality Analyzer API"}


@app.post("/analyze-typing", response_model=AnalysisResult)
def analyze_typing(data: TypingData):
    if data.total_chars == 0 or data.total_time == 0:
        raise HTTPException(status_code=400, detail="No typing data provided")

    wpm = (data.total_chars / 5) / (data.total_time / 60000)

    avg_delay = statistics.mean(data.delays) if data.delays else 0

    pause_threshold = avg_delay * 3 if avg_delay > 0 else 300
    pause_count = sum(1 for d in data.delays if d > pause_threshold)

    max_delay = max(data.delays) if data.delays else 0
    min_delay = min(data.delays) if data.delays else 0
    delay_std = statistics.stdev(data.delays) if len(data.delays) > 1 else 0

    backspace_ratio = data.backspaces / data.total_chars if data.total_chars > 0 else 0

    advanced_metrics = compute_advanced_metrics(data)
    personality_traits = compute_personality_traits(advanced_metrics)
    insights = generate_overall_insights(advanced_metrics, personality_traits)

    return AnalysisResult(
        wpm=round(wpm, 1),
        avg_delay=round(avg_delay, 1),
        pause_count=pause_count,
        max_delay=round(max_delay, 1),
        min_delay=round(min_delay, 1),
        delay_std=round(delay_std, 1),
        backspace_ratio=round(backspace_ratio, 3),
        advanced_metrics=advanced_metrics,
        personality_traits=personality_traits,
        insights=insights,
    )
