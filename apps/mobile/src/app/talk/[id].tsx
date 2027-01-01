import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, BookOpen, Film, Headphones, Sparkles } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { MOBILE_TALKS } from '@/data/corpus';
import { mobileApi } from '@/services/api';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function TalkDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const themeMode = useMobileStore((s) => s.themeMode);
  const c = themeMode === 'dark' ? mobileTheme.azure : mobileTheme.amber;

  const { data: talks = MOBILE_TALKS } = useQuery({
    queryKey: ['mobileTalks'],
    queryFn: () => mobileApi.listTalks(),
    initialData: MOBILE_TALKS,
  });

  const talk = talks.find((t) => t.id === id) ?? talks[0] ?? MOBILE_TALKS[0]!;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: c.bgBase }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { borderColor: c.borderSubtle, backgroundColor: c.bgSurface }]}
          >
            <ArrowLeft color={c.textPrimary} size={18} />
          </Pressable>
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>DISCOURSE</Text>
          <View style={{ width: 38 }} />
        </View>

        <FadeInCard style={[styles.hero, { backgroundColor: c.accentDeep, borderColor: c.borderSubtle }]}>
          <View style={styles.badges}>
            <Text style={styles.badge}>
              {Math.max(1, Math.round(talk.duration_sec / 60))} MIN · {talk.language.toUpperCase()}
            </Text>
            {talk.audio_url && <Headphones color="#FFFFFF" size={14} />}
            {talk.video_url && <Film color="#FFFFFF" size={14} />}
          </View>
          <Text style={styles.heroTitle}>{talk.title}</Text>
          <Text style={styles.heroSub}>
            {talk.work_title ?? 'OSHO Discourses'} · {talk.recorded_on?.slice(0, 4) ?? '1984'}
          </Text>
        </FadeInCard>

        {talk.summary && (
          <FadeInCard style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>OVERVIEW</Text>
            <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 22 }}>{talk.summary}</Text>
          </FadeInCard>
        )}

        {talk.central_idea_body && (
          <FadeInCard style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
            <View style={styles.between}>
              <Text style={[styles.eyebrow, { color: c.accentLight }]}>CENTRAL INSIGHT</Text>
              <Sparkles color={c.accentLight} size={15} />
            </View>
            {talk.central_idea_title && (
              <Text style={{ color: c.textPrimary, fontSize: 17, fontWeight: '600' }}>
                {talk.central_idea_title}
              </Text>
            )}
            <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 21, fontStyle: 'italic' }}>
              “{talk.central_idea_body}”
            </Text>
          </FadeInCard>
        )}

        {talk.chapters.length > 0 && (
          <FadeInCard style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
            <View style={styles.between}>
              <Text style={[styles.eyebrow, { color: c.accentLight }]}>CHAPTERS</Text>
              <BookOpen color={c.accentLight} size={15} />
            </View>
            {talk.chapters.map((ch) => (
              <View key={ch.order} style={[styles.chapterRow, { borderColor: c.borderSubtle }]}>
                <Text style={{ color: c.textPrimary, fontSize: 14, fontWeight: '600' }}>
                  0{ch.order}. {ch.title}
                </Text>
                <Text style={{ color: c.textMuted, fontSize: 12 }}>
                  {Math.max(1, Math.round(ch.duration_sec / 60))} min
                </Text>
              </View>
            ))}
          </FadeInCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 40, gap: 14 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hero: { borderRadius: 22, borderWidth: 1, padding: 22, gap: 8 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { color: '#E6F2FF', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '700', lineHeight: 33 },
  heroSub: { color: '#C9DDF5', fontSize: 13 },
  chapterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
});
