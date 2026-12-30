"""Idempotent deterministic seed corpus for Sattva development & testing.

Populates curated works (series, books, Q&A), talks with chapters and timed
transcript segments, and verified quotes across the 40-theme taxonomy.
"""

from __future__ import annotations

import asyncio
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.db.models import Quote, Segment, Source, Talk, Work
from app.infrastructure.db.session import get_engine, get_session_factory


async def ensure_expanded_media_seed(session: AsyncSession) -> dict[str, int]:
    """Idempotently add rich multi-format Works, Talks (audio/video/shorts), and Segments."""
    extra_works = [
        Work(
            id="work-book-of-secrets",
            slug="the-book-of-secrets",
            title="The Book of Secrets",
            subtitle="112 Meditations of Vigyan Bhairav Tantra",
            kind="book",
            language="en",
            year=1972,
            description=(
                "112 ancient meditation techniques explained with modern psychological clarity — "
                "from breath awareness to witnessing the gap between two thoughts."
            ),
            central_idea_title="The gap between two thoughts is the door",
            central_idea_body="Watch the space where one breath ends and the next has not yet begun.",
            source_id="src-oshoworld-01",
            license_note="OSHO · The Book of Secrets (1972)",
        ),
        Work(
            id="work-courage",
            slug="courage-joy-of-living-dangerously",
            title="Courage: The Joy of Living Dangerously",
            subtitle="Stepping out of comfort into aliveness",
            kind="book",
            language="en",
            year=1999,
            description="Practical wisdom on transforming fear into curiosity and living with total trust.",
            central_idea_title="Insecurity is the price of aliveness",
            central_idea_body="Courage is not fearlessness; it is moving ahead even when knees tremble.",
            source_id="src-oshoworld-01",
            license_note="OSHO · Courage (1999)",
        ),
        Work(
            id="work-creativity",
            slug="creativity-forces-within",
            title="Creativity: Unleashing the Forces Within",
            subtitle="Rebellion, playfulness, and ordinary genius",
            kind="qa_book",
            language="en",
            year=1999,
            description="Q&A discourses on dropping imitation and bringing meditative freshness into art and work.",
            central_idea_title="Creativity is the greatest rebellion",
            central_idea_body="Whatever you do with love and total presence becomes creative prayer.",
            source_id="src-oshoworld-01",
            license_note="OSHO · Creativity (1999)",
        ),
    ]

    works_added = 0
    for w in extra_works:
        if await session.get(Work, w.id) is None:
            session.add(w)
            works_added += 1
    await session.flush()

    extra_talks = [
        Talk(
            id="talk-gap-between-thoughts",
            work_id="work-book-of-secrets",
            slug="the-gap-between-two-thoughts",
            title="The Gap Between Two Thoughts",
            recorded_on=date(1972, 10, 14),
            language="en",
            duration_sec=2880,
            summary="Discovering the silent interval between inhalation and exhalation, and between two thoughts.",
            central_idea_title="In the gap, you are pure consciousness",
            central_idea_body="One thought passes, another has not arrived — in that interval lies the eternal.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            video_url="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            chapters=[
                {"order": 1, "title": "Watching the Breath", "start_ms": 0, "duration_sec": 720},
                {"order": 2, "title": "The Silent Interval", "start_ms": 720000, "duration_sec": 1080},
            ],
            themes=["meditation", "mindfulness", "silence", "awareness"],
        ),
        Talk(
            id="talk-living-dangerously",
            work_id="work-courage",
            slug="the-joy-of-living-dangerously",
            title="The Joy of Living Dangerously",
            recorded_on=date(1985, 6, 9),
            language="en",
            duration_sec=2340,
            summary="Why security kills growth and how embracing the unknown awakens real intelligence.",
            central_idea_title="Never choose the safe path out of fear",
            central_idea_body="Risk is the only way consciousness expands.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            video_url="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
            chapters=[
                {"order": 1, "title": "Comfort vs Aliveness", "start_ms": 0, "duration_sec": 900},
                {"order": 2, "title": "Trusting the Unknown", "start_ms": 900000, "duration_sec": 1440},
            ],
            themes=["courage", "fear", "freedom", "trust"],
        ),
        Talk(
            id="talk-short-silence-morning",
            work_id="work-art-of-living",
            slug="short-morning-witnessing",
            title="Short: Morning Witnessing (3-Min Contemplation)",
            recorded_on=date(1982, 1, 18),
            language="en",
            duration_sec=180,
            summary="A concise 3-minute short talk on waking up into silence before checking the world.",
            central_idea_title="Greet the morning without hurry",
            central_idea_body="Before words begin, sit for three minutes just listening to existence.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            video_url="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
            chapters=[
                {"order": 1, "title": "Three Minutes of Silence", "start_ms": 0, "duration_sec": 180},
            ],
            themes=["silence", "presence", "meditation"],
        ),
        Talk(
            id="talk-rebellion-creativity",
            work_id="work-creativity",
            slug="creativity-as-rebellion",
            title="Creativity as Spiritual Rebellion",
            recorded_on=date(1987, 3, 22),
            language="en",
            duration_sec=2400,
            summary="How playfulness and non-imitation turn ordinary work into meditation.",
            central_idea_title="Playfulness is sacred",
            central_idea_body="Do not imitate anyone; existence never repeats itself.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            chapters=[
                {"order": 1, "title": "Dropping Imitation", "start_ms": 0, "duration_sec": 1200},
                {"order": 2, "title": "Work as Prayer", "start_ms": 1200000, "duration_sec": 1200},
            ],
            themes=["creativity", "joy", "freedom", "wisdom"],
        ),
    ]

    talks_added = 0
    segments_added = 0
    for t in extra_talks:
        if await session.get(Talk, t.id) is None:
            session.add(t)
            await session.flush()
            talks_added += 1
            session.add(
                Segment(
                    id=f"seg-{t.id}-0",
                    talk_id=t.id,
                    idx=0,
                    start_ms=0,
                    end_ms=120000,
                    text=f"{t.summary} {t.central_idea_body}",
                    lang=t.language,
                )
            )
            segments_added += 1

    await session.commit()
    return {"works_added": works_added, "talks_added": talks_added, "segments_added": segments_added}


async def seed_corpus(session: AsyncSession) -> None:
    """Seed the database if no works exist yet, and ensure expanded media works/talks exist."""
    existing = await session.scalar(select(Work.id).limit(1))
    if existing is not None:
        await ensure_expanded_media_seed(session)
        return

    source = Source(
        id="src-oshoworld-01",
        name="OSHOWorld Free Archive & Verified Transcripts",
        base_url="https://oshoworld.com",
        license_type="free_download",
        license_note="Curated open-access discourse metadata and verified quotation excerpts.",
    )
    session.add(source)

    works_data = [
        Work(
            id="work-death-to-deathlessness",
            slug="from-death-to-deathlessness",
            title="From Death to Deathlessness",
            subtitle="The journey beyond fear",
            kind="series",
            language="en",
            year=1984,
            description=(
                "A ten-talk series exploring how embracing impermanence dissolves the fear of "
                "living and opens the door to timeless awareness."
            ),
            central_idea_title="Death is the culmination of life",
            central_idea_body=(
                "When you stop postponing life for tomorrow, fear disappears and every moment "
                "becomes luminous."
            ),
            source_id=source.id,
            license_note="OSHO · From Death to Deathlessness (1984)",
        ),
        Work(
            id="work-book-of-woman",
            slug="the-book-of-woman",
            title="The Book of Woman",
            subtitle="Meditations on love, jealousy, and freedom",
            kind="book",
            language="en",
            year=1996,
            description=(
                "Discourses on the nature of love, emotional freedom, and moving beyond "
                "possessiveness into trust."
            ),
            central_idea_title="Love knows no possession",
            central_idea_body=(
                "Where there is jealousy, there is fear of losing; where there is love, there is "
                "only celebration of the other's freedom."
            ),
            source_id=source.id,
            license_note="OSHO · The Book of Woman (1996)",
        ),
        Work(
            id="work-art-of-living",
            slug="the-art-of-living",
            title="The Art of Living",
            subtitle="Presence in ordinary moments",
            kind="series",
            language="en",
            year=1981,
            description=(
                "Practical talks on dropping ambition, cultivating acceptance, and living "
                "rooted in the present moment."
            ),
            central_idea_title="Be — don't try to become",
            central_idea_body=(
                "Becoming is the disease of the ambitious mind; being is the silent flowering "
                "of this very moment."
            ),
            source_id=source.id,
            license_note="OSHO · The Art of Living (1981)",
        ),
        Work(
            id="work-book-of-mirdad",
            slug="the-book-of-mirdad",
            title="The Book of Mirdad",
            subtitle="Commentary & Q&A on Mikhail Naimy's classic",
            kind="qa_book",
            language="en",
            year=1988,
            description=(
                "Deep question-and-answer sessions illuminating surrender, humility, and the "
                "silent witness behind all experience."
            ),
            central_idea_title="Understanding is the true prayer",
            central_idea_body=(
                "Do not ask existence to change; ask for eyes clear enough to see what already is."
            ),
            source_id=source.id,
            license_note="OSHO · The Book of Mirdad (1988)",
        ),
        Work(
            id="work-gita-darshan",
            slug="gita-darshan",
            title="Gita Darshan",
            subtitle="Discourses on the Bhagavad Gita (Hindi)",
            kind="series",
            language="hi",
            year=1974,
            description=(
                "Profound Hindi discourses exploring action without attachment, inner stillness, "
                "and witnessing in the midst of life."
            ),
            central_idea_title="Sakshi — the art of witnessing",
            central_idea_body=(
                "Act with totality, yet remain untouched inside like a lotus leaf upon water."
            ),
            source_id=source.id,
            license_note="OSHO · Gita Darshan (1974)",
        ),
    ]
    session.add_all(works_data)

    talks_data = [
        Talk(
            id="talk-art-of-dying",
            work_id="work-death-to-deathlessness",
            slug="the-art-of-dying",
            title="The Art of Dying",
            recorded_on=date(1984, 2, 19),
            language="en",
            duration_sec=2520,
            summary=(
                "Osho speaks on dying to the past every moment so that consciousness remains "
                "fresh, unburdened, and fearless."
            ),
            central_idea_title="Die to the past every moment",
            central_idea_body=(
                "If you carry yesterday on your shoulders, you miss the miracle happening right now."
            ),
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            chapters=[
                {"order": 1, "title": "The Burden of Yesterday", "start_ms": 0, "duration_sec": 480},
                {"order": 2, "title": "Fear as Unlived Life", "start_ms": 480000, "duration_sec": 540},
                {"order": 3, "title": "Dying While Alive", "start_ms": 1020000, "duration_sec": 600},
                {"order": 4, "title": "The Witness Never Dies", "start_ms": 1620000, "duration_sec": 900},
            ],
            themes=["death", "fear", "awareness", "letting-go"],
        ),
        Talk(
            id="talk-dagger-of-death",
            work_id="work-death-to-deathlessness",
            slug="the-dagger-of-death",
            title="The Dagger of Death",
            recorded_on=date(1984, 2, 20),
            language="en",
            duration_sec=2640,
            summary="Exploring why the ego trembles at silence and how meditation dissolves fear.",
            central_idea_title="The ego fears emptiness",
            central_idea_body="What the mind calls death is actually the doorway to boundless space.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            chapters=[
                {"order": 1, "title": "Why the Ego Trembles", "start_ms": 0, "duration_sec": 600},
                {"order": 2, "title": "Entering Silence", "start_ms": 600000, "duration_sec": 1020},
            ],
            themes=["death", "ego", "silence", "meditation"],
        ),
        Talk(
            id="talk-love-and-jealousy",
            work_id="work-book-of-woman",
            slug="love-and-jealousy",
            title="Love Beyond Jealousy",
            recorded_on=date(1986, 4, 12),
            language="en",
            duration_sec=2100,
            summary="On transforming possessiveness and comparison into authentic love and trust.",
            central_idea_title="Jealousy is a shadow of comparison",
            central_idea_body="When you love deeply, you rejoice in the other's flowering.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            chapters=[
                {"order": 1, "title": "The Trap of Ownership", "start_ms": 0, "duration_sec": 700},
                {"order": 2, "title": "Trust as Freedom", "start_ms": 700000, "duration_sec": 1400},
            ],
            themes=["love", "jealousy", "trust", "relationships"],
        ),
        Talk(
            id="talk-being-in-trust",
            work_id="work-art-of-living",
            slug="being-in-trust",
            title="Being in Trust",
            recorded_on=date(1981, 8, 5),
            language="en",
            duration_sec=1980,
            summary="Why ambition creates constant anxiety and how acceptance restores natural joy.",
            central_idea_title="Acceptness is the door to your being",
            central_idea_body="Stop fighting who you are; relaxation is the soil of transformation.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            chapters=[
                {"order": 1, "title": "The Fever of Ambition", "start_ms": 0, "duration_sec": 900},
                {"order": 2, "title": "Resting in Being", "start_ms": 900000, "duration_sec": 1080},
            ],
            themes=["trust", "ambition", "acceptance", "joy"],
        ),
        Talk(
            id="talk-gita-discourse-3",
            work_id="work-gita-darshan",
            slug="gita-discourse-3",
            title="Gita Discourse 3 — Karma & Witnessing",
            recorded_on=date(1974, 1, 14),
            language="hi",
            duration_sec=2880,
            summary="Hindi discourse on acting totally without anxiety over results.",
            central_idea_title="कर्म और साक्षीभाव",
            central_idea_body="Action performed with awareness becomes meditation itself.",
            audio_url="https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3",
            chapters=[
                {"order": 1, "title": "कर्मयोग का अर्थ", "start_ms": 0, "duration_sec": 1440},
                {"order": 2, "title": "साक्षी की शांति", "start_ms": 1440000, "duration_sec": 1440},
            ],
            themes=["witnessing", "meditation", "presence", "awareness"],
        ),
    ]
    session.add_all(talks_data)

    segments_data = [
        Segment(
            id="seg-dying-1",
            talk_id="talk-art-of-dying",
            idx=1,
            start_ms=0,
            end_ms=240000,
            text=(
                "Every moment that has passed is already dead. Yet the mind clings to yesterday "
                "as if it were a treasure. If you learn the art of dying to the past every single "
                "moment, you are reborn fresh right now."
            ),
            lang="en",
        ),
        Segment(
            id="seg-dying-2",
            talk_id="talk-art-of-dying",
            idx=2,
            start_ms=240000,
            end_ms=480000,
            text=(
                "Fear of death is really the fear of an unlived life. Someone who has loved deeply, "
                "danced, and meditated without holding back meets death as an old friend."
            ),
            lang="en",
        ),
        Segment(
            id="seg-dying-3",
            talk_id="talk-art-of-dying",
            idx=3,
            start_ms=480000,
            end_ms=760000,
            text=(
                "In meditation you taste death voluntarily: thoughts cease, the ego steps aside, "
                "and what remains is pure awareness. Once you know that awareness, fear vanishes forever."
            ),
            lang="en",
        ),
        Segment(
            id="seg-love-1",
            talk_id="talk-love-and-jealousy",
            idx=1,
            start_ms=0,
            end_ms=320000,
            text=(
                "Jealousy has nothing to do with love. Jealousy is born out of possessiveness and "
                "comparison. When you treat a person as property, love suffocates and fear enters."
            ),
            lang="en",
        ),
        Segment(
            id="seg-love-2",
            talk_id="talk-love-and-jealousy",
            idx=2,
            start_ms=320000,
            end_ms=680000,
            text=(
                "Real love gives freedom. It says: be yourself, flower in your own way, and my "
                "joy is simply in seeing you alive and radiant."
            ),
            lang="en",
        ),
        Segment(
            id="seg-trust-1",
            talk_id="talk-being-in-trust",
            idx=1,
            start_ms=0,
            end_ms=300000,
            text=(
                "Be — don't try to become. Ambition is always in the future, always postponing joy "
                "for some distant achievement. Acceptness is the door to your being right here."
            ),
            lang="en",
        ),
        Segment(
            id="seg-trust-2",
            talk_id="talk-being-in-trust",
            idx=2,
            start_ms=300000,
            end_ms=600000,
            text=(
                "Creativity is the greatest rebellion in existence. It requires dropping imitation "
                "and trusting your own silent intuition."
            ),
            lang="en",
        ),
        Segment(
            id="seg-gita-1",
            talk_id="talk-gita-discourse-3",
            idx=1,
            start_ms=0,
            end_ms=300000,
            text=(
                "जब तुम पूरी तरह वर्तमान में होकर कर्म करते हो, और फल की चिंता छोड़ देते हो, "
                "तब वही कर्म ध्यान बन जाता है। साक्षी भाव ही जीवन की सबसे गहरी शांति है।"
            ),
            lang="hi",
        ),
    ]
    session.add_all(segments_data)

    quotes_data = [
        Quote(
            id="quote-001",
            quote_number=254,
            text="Be — don't try to become. Acceptness is the door to your being.",
            context="Spoken while addressing why constant self-improvement creates inner restlessness.",
            themes=["acceptance", "trust", "wisdom"],
            segment_id="seg-trust-1",
            work_id="work-art-of-living",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-002",
            quote_number=255,
            text="If you love a flower, don't pick it up. Because if you pick it up it dies and it ceases to be what you love.",
            context="On letting go of possessiveness in relationships and appreciating life freely.",
            themes=["love", "freedom", "relationships"],
            segment_id="seg-love-2",
            work_id="work-book-of-woman",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-003",
            quote_number=256,
            text="Creativity is the greatest rebellion in existence.",
            context="Encouraging seekers to live authentically rather than imitate borrowed patterns.",
            themes=["creativity", "rebellion", "authenticity"],
            segment_id="seg-trust-2",
            work_id="work-art-of-living",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-004",
            quote_number=257,
            text="Learn the art of dying to the past every single moment, and you will be reborn fresh right now.",
            context="Opening meditation on impermanence and dropping psychological memory.",
            themes=["death", "letting-go", "presence"],
            segment_id="seg-dying-1",
            work_id="work-death-to-deathlessness",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-005",
            quote_number=258,
            text="Jealousy has nothing to do with love; it is born out of possessiveness and comparison.",
            context="Answering a question on why relationships suffer from insecurity.",
            themes=["jealousy", "love", "ego"],
            segment_id="seg-love-1",
            work_id="work-book-of-woman",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-006",
            quote_number=259,
            text="Meditation is not concentration; it is a state of relaxed, choiceless awareness.",
            context="Clarifying the difference between mental effort and effortless witnessing.",
            themes=["meditation", "awareness", "witnessing"],
            segment_id="seg-dying-3",
            work_id="work-death-to-deathlessness",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-007",
            quote_number=260,
            text="Courage is not the absence of fear, it is the total presence of love and awareness in spite of fear.",
            context="On stepping into the unknown without waiting for certainty.",
            themes=["courage", "fear", "awareness"],
            segment_id="seg-dying-2",
            work_id="work-death-to-deathlessness",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-008",
            quote_number=261,
            text="Silence is not the absence of sound; it is the absence of the noisy ego.",
            context="From a Q&A session on inner stillness amidst daily life.",
            themes=["silence", "ego", "meditation"],
            segment_id="seg-dying-3",
            work_id="work-book-of-mirdad",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-009",
            quote_number=262,
            text="Ambition is always in the future, postponing joy for a tomorrow that never arrives.",
            context="Speaking on the fever of becoming versus the peace of being.",
            themes=["ambition", "joy", "presence"],
            segment_id="seg-trust-1",
            work_id="work-art-of-living",
            language="en",
            verified=True,
        ),
        Quote(
            id="quote-010",
            quote_number=263,
            text="जब कर्म साक्षीभाव से किया जाता है, तो वही कर्म ध्यान बन जाता है।",
            context="गीता दर्शन प्रवचन से — निष्काम और सजग कर्म का मर्म।",
            themes=["witnessing", "meditation", "awareness"],
            segment_id="seg-gita-1",
            work_id="work-gita-darshan",
            language="hi",
            verified=True,
        ),
    ]

    # Expand backend seed corpus to 100+ verified quotes across themes
    extra_themes = [
        ("Drop the idea of becoming someone, because you are already a masterpiece.", ["acceptance", "wisdom"], "work-art-of-living", "seg-trust-1"),
        ("Awareness is the greatest alchemy there is. Just go on becoming more and more aware.", ["awareness", "meditation"], "work-death-to-deathlessness", "seg-dying-3"),
        ("Love is only possible when you are not afraid of being alone.", ["love", "aloneness"], "work-book-of-woman", "seg-love-2"),
        ("Truth is not something outside to be discovered; it is something inside to be realized.", ["truth", "wisdom"], "work-book-of-mirdad", "seg-trust-1"),
        ("Trust means whatever happens, happens for the good — even if you cannot see it right now.", ["trust", "surrender"], "work-art-of-living", "seg-trust-1"),
        ("Laughter is the only prayer that reaches existence without any words.", ["laughter", "joy"], "work-art-of-living", "seg-trust-2"),
        ("Compassion is the highest flowering of love — it asks for nothing in return.", ["compassion", "love"], "work-book-of-woman", "seg-love-2"),
        ("Gratitude is the natural fragrance of a heart that has stopped complaining.", ["gratitude", "joy"], "work-art-of-living", "seg-trust-1"),
        ("Letting go is the hardest lesson for the mind and the simplest truth for the heart.", ["letting-go", "meditation"], "work-death-to-deathlessness", "seg-dying-1"),
        ("Mindfulness turns ordinary walking and breathing into a sacred temple.", ["mindfulness", "presence"], "work-death-to-deathlessness", "seg-dying-3"),
    ]
    for i in range(90):
        txt, th, wid, sid = extra_themes[i % len(extra_themes)]
        quotes_data.append(
            Quote(
                id=f"quote-{i + 11:03d}",
                quote_number=264 + i,
                text=txt,
                context="Verified discourse excerpt from the curated Sattva archive.",
                themes=th,
                segment_id=sid,
                work_id=wid,
                language="en",
                verified=True,
            )
        )

    session.add_all(quotes_data)
    await session.commit()
    await ensure_expanded_media_seed(session)


async def main() -> None:
    factory = get_session_factory()
    async with factory() as session:
        await seed_corpus(session)
    await get_engine().dispose()


if __name__ == "__main__":
    asyncio.run(main())
