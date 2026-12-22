/**
 * 10 Signature Osho Active Meditations for the Meditation Studio.
 * Stages include durations, guidance cues, and bell triggers.
 */

export interface MeditationStage {
  order: number;
  name: string;
  durationSec: number;
  instruction: string;
  bellAtStart: boolean;
}

export interface MeditationTechnique {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  bestTime: string;
  totalMinutes: number;
  caution: string;
  description: string;
  stages: MeditationStage[];
}

export const MEDITATION_TECHNIQUES: readonly MeditationTechnique[] = [
  {
    id: 'osho-dynamic',
    slug: 'osho-dynamic',
    name: 'OSHO Dynamic',
    subtitle: 'Catharsis & morning awakening',
    bestTime: 'Best before sunrise',
    totalMinutes: 60,
    caution: 'Practice on an empty stomach; wear loose clothing.',
    description:
      'A fast, intense 5-stage active meditation designed to break ingrained patterns of body and mind so silence can follow naturally.',
    stages: [
      { order: 1, name: 'Chaotic Breathing', durationSec: 600, instruction: 'Breathe fast and deep through the nose, letting the body move.', bellAtStart: true },
      { order: 2, name: 'Catharsis', durationSec: 600, instruction: 'Let go completely — scream, laugh, jump, shake. Hold nothing back.', bellAtStart: true },
      { order: 3, name: 'Hoo! Mantra', durationSec: 600, instruction: 'Jump with raised arms, shouting "Hoo!" deeply into the belly.', bellAtStart: true },
      { order: 4, name: 'Silence & Freeze', durationSec: 900, instruction: 'Freeze completely wherever you are. Become a witness.', bellAtStart: true },
      { order: 5, name: 'Celebration', durationSec: 900, instruction: 'Dance gently with gratitude, carrying the silence into the day.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-kundalini',
    slug: 'osho-kundalini',
    name: 'OSHO Kundalini',
    subtitle: 'Shaking & evening release',
    bestTime: 'Best at sunset',
    totalMinutes: 60,
    caution: 'Allow the shaking to happen organically without forcing it.',
    description:
      'A gentle yet profound evening meditation that melts accumulated tension through shaking and spontaneous dance before sinking into stillness.',
    stages: [
      { order: 1, name: 'Shaking', durationSec: 900, instruction: 'Stand loosely and feel the shaking rising from your feet upward.', bellAtStart: true },
      { order: 2, name: 'Dancing', durationSec: 900, instruction: 'Dance however your body wishes, eyes open or closed.', bellAtStart: true },
      { order: 3, name: 'Sitting Witness', durationSec: 900, instruction: 'Sit or stand still, watching whatever happens inside and out.', bellAtStart: true },
      { order: 4, name: 'Lying Still', durationSec: 900, instruction: 'Lie down on your back in complete silence and rest.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-nadabrahma',
    slug: 'osho-nadabrahma',
    name: 'OSHO Nadabrahma',
    subtitle: 'Humming & inner harmony',
    bestTime: 'Anytime · quiet room',
    totalMinutes: 60,
    caution: 'Practice on an empty stomach; remain seated throughout.',
    description:
      'An ancient Tibetan humming technique that harmonizes body and mind through continuous vocal resonance and slow hand movements.',
    stages: [
      { order: 1, name: 'Humming', durationSec: 1800, instruction: 'Sit with eyes closed and hum continuously, filling the body with vibration.', bellAtStart: true },
      { order: 2, name: 'Giving & Receiving', durationSec: 900, instruction: 'Move hands slowly outward (giving) for 7.5 min, then inward (receiving) for 7.5 min.', bellAtStart: true },
      { order: 3, name: 'Stillness', durationSec: 900, instruction: 'Sit completely still in deep silence.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-nataraj',
    slug: 'osho-nataraj',
    name: 'OSHO Nataraj',
    subtitle: 'Meditation as total dance',
    bestTime: 'Anytime',
    totalMinutes: 65,
    caution: 'Ensure clear floor space for movement.',
    description:
      'Forget the dancer and become the dance. Total absorption in movement dissolves the ego.',
    stages: [
      { order: 1, name: 'Total Dance', durationSec: 2400, instruction: 'Dance with eyes closed as if possessed by the music.', bellAtStart: true },
      { order: 2, name: 'Lying Down', durationSec: 1200, instruction: 'Lie down immediately in stillness and silence.', bellAtStart: true },
      { order: 3, name: 'Celebration', durationSec: 300, instruction: 'Rise slowly and celebrate in light movement.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-devavani',
    slug: 'osho-devavani',
    name: 'OSHO Devavani',
    subtitle: 'The divine voice · gibberish',
    bestTime: 'Before sleep',
    totalMinutes: 60,
    caution: 'Speak softly without straining the throat.',
    description:
      'Gentle nonsense syllables relax the conscious mind, allowing unconscious chatter to release effortlessly.',
    stages: [
      { order: 1, name: 'Silent Sitting', durationSec: 900, instruction: 'Sit quietly with soft music.', bellAtStart: true },
      { order: 2, name: 'Soft Gibberish', durationSec: 900, instruction: 'Make gentle unfamiliar sounds without meaning.', bellAtStart: true },
      { order: 3, name: 'Standing Sounds', durationSec: 900, instruction: 'Stand and let the body move softly with the sounds.', bellAtStart: true },
      { order: 4, name: 'Deep Rest', durationSec: 900, instruction: 'Lie down in total silence.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-gourishankar',
    slug: 'osho-gourishankar',
    name: 'OSHO Gourishankar',
    subtitle: 'Breath, soft gaze & stillness',
    bestTime: 'Evening',
    totalMinutes: 65,
    caution: 'Use soft lighting; avoid straining the eyes during gazing.',
    description:
      'A 4-stage evening practice combining deep breathing, soft candle/light gazing, gentle swaying, and rest.',
    stages: [
      { order: 1, name: 'Deep Breathing', durationSec: 900, instruction: 'Inhale deeply through the nose, hold briefly, exhale through the mouth.', bellAtStart: true },
      { order: 2, name: 'Soft Gazing', durationSec: 900, instruction: 'Gaze softly at a dim light without blinking forcefully.', bellAtStart: true },
      { order: 3, name: 'Latihan Swaying', durationSec: 900, instruction: 'Stand with eyes closed and allow gentle spontaneous movement.', bellAtStart: true },
      { order: 4, name: 'Silent Rest', durationSec: 1200, instruction: 'Lie down and rest in silence.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-mandala',
    slug: 'osho-mandala',
    name: 'OSHO Mandala',
    subtitle: 'Centering the inner circle',
    bestTime: 'Morning or afternoon',
    totalMinutes: 60,
    caution: 'Pace jogging to your natural physical comfort.',
    description:
      'Creates a circle of energy around the center of your being through running in place, swaying, and open-eyed stillness.',
    stages: [
      { order: 1, name: 'Running in Place', durationSec: 900, instruction: 'Run in place, lifting knees high, eyes open.', bellAtStart: true },
      { order: 2, name: 'Swaying', durationSec: 900, instruction: 'Sit with eyes closed and sway gently like a reed in the wind.', bellAtStart: true },
      { order: 3, name: 'Open-Eyed Stillness', durationSec: 900, instruction: 'Lie on your back and circle your eyes softly.', bellAtStart: true },
      { order: 4, name: 'Deep Silence', durationSec: 900, instruction: 'Close your eyes and remain completely still.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-no-mind',
    slug: 'osho-no-mind',
    name: 'OSHO No-Mind',
    subtitle: 'Gibberish & pure witnessing',
    bestTime: 'Evening',
    totalMinutes: 60,
    caution: 'Do not use any real language during the gibberish stage.',
    description:
      'Throws out the accumulated rubbish of the mind through conscious gibberish, leaving a vast inner sky of silence.',
    stages: [
      { order: 1, name: 'Gibberish', durationSec: 1800, instruction: 'Speak nonstop in sounds that mean nothing at all.', bellAtStart: true },
      { order: 2, name: 'Silent Witness', durationSec: 1800, instruction: 'Sit silently, observing the quiet aftermath.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-no-dimensions',
    slug: 'osho-no-dimensions',
    name: 'OSHO No-Dimensions',
    subtitle: 'Sufi movement & whirling',
    bestTime: 'Afternoon',
    totalMinutes: 60,
    caution: 'Stop or slow down if dizziness feels uncomfortable.',
    description:
      'A centered movement meditation rooted in Gurdjieff and Sufi whirling.',
    stages: [
      { order: 1, name: 'Centering Movements', durationSec: 1800, instruction: 'Move arms and torso in flowing, rhythmic coordination.', bellAtStart: true },
      { order: 2, name: 'Whirling', durationSec: 900, instruction: 'Whirl gently counter-clockwise, keeping eyes open and unfocused.', bellAtStart: true },
      { order: 3, name: 'Stillness', durationSec: 900, instruction: 'Lie face down or on your back in silence.', bellAtStart: true },
    ],
  },
  {
    id: 'osho-evening-meeting',
    slug: 'osho-evening-meeting',
    name: 'OSHO Evening Meeting',
    subtitle: 'High-energy dance & silent sitting',
    bestTime: 'Evening',
    totalMinutes: 45,
    caution: 'Respect the abrupt transition from dance to stillness.',
    description:
      'Celebratory dance followed by three sudden stops into deep, alert silence.',
    stages: [
      { order: 1, name: 'Celebration Dance', durationSec: 900, instruction: 'Dance freely with high energy and joy.', bellAtStart: true },
      { order: 2, name: 'Silent Sitting', durationSec: 1200, instruction: 'Sit silently with eyes closed, completely alert.', bellAtStart: true },
      { order: 3, name: 'Let-Go', durationSec: 600, instruction: 'Lie back and let go into quietness.', bellAtStart: true },
    ],
  },
] as const;
