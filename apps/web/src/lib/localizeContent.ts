import type { QuoteDTO, SupportedLocale, TalkDTO } from '@sattva/shared';

type LocaleMap = Partial<Record<SupportedLocale, string>>;

/**
 * Curated multilingual translations for flagship quotes and talks across
 * all 7 supported languages (EN, HI, ES, DE, PT, JA, FR).
 */
const QUOTE_TEXT_TRANSLATIONS: Record<string, LocaleMap> = {
  'quote-001': {
    hi: 'होने में रहो — बनने की दौड़ मत लगाओ। स्वीकार ही तुम्हारे अस्तित्व का द्वार है।',
    es: 'Sé — no intentes llegar a ser. La aceptación es la puerta hacia tu ser.',
    de: 'Sei — versuche nicht zu werden. Annahme ist die Tür zu deinem Sein.',
    pt: 'Seja — não tente tornar-se. A aceitação é a porta para o seu ser.',
    ja: 'ただ在りなさい — 何者かになろうとしないで。受容こそがあなたの存在への扉です。',
    fr: 'Sois — n’essaie pas de devenir. L’acceptation est la porte de ton être.',
  },
  'quote-002': {
    hi: 'यदि तुम किसी फूल से प्रेम करते हो, तो उसे तोड़ो मत। क्योंकि तोड़ते ही वह मर जाता है।',
    es: 'Si amas una flor, no la arranques. Porque si la arrancas muere y deja de ser lo que amas.',
    de: 'Wenn du eine Blume liebst, pflücke sie nicht. Denn wenn du sie pflückst, stirbt sie.',
    pt: 'Se você ama uma flor, não a colha. Porque se a colher ela morre e deixa de ser o que você ama.',
    ja: '花を愛するなら、摘み取らないで。摘めばそれは枯れ、愛したものではなくなるから。',
    fr: 'Si tu aimes une fleur, ne la cueille pas. Car si tu la cueilles, elle meurt.',
  },
  'quote-003': {
    hi: 'सृजनात्मकता इस अस्तित्व में सबसे बड़ा विद्रोह है।',
    es: 'La creatividad es la mayor rebelión que existe.',
    de: 'Kreativität ist die größte Rebellion im Dasein.',
    pt: 'A criatividade é a maior rebelião da existência.',
    ja: '創造性こそが、存在における最大の反逆です。',
    fr: 'La créativité est la plus grande rébellion de l’existence.',
  },
  'quote-004': {
    hi: 'हर क्षण अतीत के प्रति मरने की कला सीखो, और तुम अभी इसी पल ताज़ा पुनर्जन्म लोगे।',
    es: 'Aprende el arte de morir al pasado en cada instante, y renacerás fresco ahora mismo.',
    de: 'Lerne die Kunst, in jedem Moment für die Vergangenheit zu sterben, und du wirst neu geboren.',
    pt: 'Aprenda a arte de morrer para o passado a cada instante, e renascerá renovado agora.',
    ja: '毎瞬、過去に死ぬ術を学びなさい。そうすれば今この瞬間に新しく生まれ変わります。',
    fr: 'Apprends l’art de mourir au passé à chaque instant, et tu renaîtras frais maintenant.',
  },
  'quote-005': {
    hi: 'ईर्ष्या का प्रेम से कोई संबंध नहीं है; यह स्वामित्व और तुलना से जन्म लेती है।',
    es: 'Los celos no tienen nada que ver con el amor; nacen de la posesión y la comparación.',
    de: 'Eifersucht hat nichts mit Liebe zu tun; sie entsteht aus Besitzdenken und Vergleich.',
    pt: 'O ciúme não tem nada a ver com amor; nasce da posse e da comparação.',
    ja: '嫉妬は愛とは無関係です。それは所有欲と比較から生まれます。',
    fr: 'La jalousie n’a rien à voir avec l’amour ; elle naît de la possession et de la comparaison.',
  },
  'quote-006': {
    hi: 'ध्यान एकाग्रता नहीं है; यह विश्रामपूर्ण, निर्विकल्प सजगता की अवस्था है।',
    es: 'La meditación no es concentración; es un estado de consciencia relajada y sin elección.',
    de: 'Meditation ist keine Konzentration; sie ist ein Zustand entspannter, wahlloser Wachheit.',
    pt: 'Meditação não é concentração; é um estado de consciência relaxada e sem escolha.',
    ja: '瞑想は集中ではありません。くつろいだ、選択なき気づきの状態です。',
    fr: 'La méditation n’est pas la concentration ; c’est un état de conscience détendue et sans choix.',
  },
};

const TALK_TITLE_TRANSLATIONS: Record<string, LocaleMap> = {
  'talk-art-of-dying': {
    hi: 'मृत्यु की कला (The Art of Dying)',
    es: 'El Arte de Morir',
    de: 'Die Kunst des Sterbens',
    pt: 'A Arte de Morrer',
    ja: '死の芸術 (The Art of Dying)',
    fr: 'L’Art de Mourir',
  },
  'talk-love-and-jealousy': {
    hi: 'ईर्ष्या से परे प्रेम',
    es: 'El Amor Más Allá de los Celos',
    de: 'Liebe Jenseits der Eifersucht',
    pt: 'O Amor Além do Ciúme',
    ja: '嫉妬を超えた愛',
    fr: 'L’Amour Au-Delà de la Jalousie',
  },
  'talk-being-in-trust': {
    hi: 'विश्वास में होना',
    es: 'Estar en Confianza',
    de: 'Im Vertrauen Sein',
    pt: 'Estar em Confiança',
    ja: '信頼のうちに在る',
    fr: 'Être dans la Confiance',
  },
};

const TALK_SUMMARY_TRANSLATIONS: Record<string, LocaleMap> = {
  'talk-art-of-dying': {
    hi: 'ओशो बताते हैं कि हर क्षण अतीत के प्रति मरने से चेतना कैसे ताज़ा और निर्भय रहती है।',
    es: 'Osho habla sobre morir al pasado en cada momento para que la consciencia permanezca fresca y sin miedo.',
    de: 'Osho spricht darüber, in jedem Moment für die Vergangenheit zu sterben, damit das Bewusstsein furchtlos bleibt.',
    pt: 'Osho fala sobre morrer para o passado a cada instante para que a consciência permaneça livre do medo.',
    ja: '毎瞬、過去に死ぬことで、いかにして意識が新鮮で恐れのないままでいられるかをOshoが語ります。',
    fr: 'Osho explique comment mourir au passé à chaque instant garde la conscience fraîche et sans peur.',
  },
};

export function localizeQuote<T extends QuoteDTO>(quote: T, locale: SupportedLocale): T {
  if (locale === 'en') return quote;
  const translatedText = QUOTE_TEXT_TRANSLATIONS[quote.id]?.[locale];
  const translatedTalkTitle = quote.talk_id
    ? TALK_TITLE_TRANSLATIONS[quote.talk_id]?.[locale]
    : undefined;
  return {
    ...quote,
    text: translatedText ?? quote.text,
    talk_title: translatedTalkTitle ?? quote.talk_title,
  };
}

export function localizeTalk<T extends TalkDTO>(talk: T, locale: SupportedLocale): T {
  if (locale === 'en') return talk;
  return {
    ...talk,
    title: TALK_TITLE_TRANSLATIONS[talk.id]?.[locale] ?? talk.title,
    summary: TALK_SUMMARY_TRANSLATIONS[talk.id]?.[locale] ?? talk.summary,
  };
}
