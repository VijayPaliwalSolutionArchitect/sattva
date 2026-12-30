import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { TalkDTO } from '@sattva/shared';
import { BookOpen, Film, Headphones, X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { MOBILE_TALKS, MOBILE_WORKS } from '@/data/corpus';
import { mobileApi } from '@/services/api';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function CorpusScreen() {
  const { themeMode } = useMobileStore();
  const c = themeMode === 'dark' ? mobileTheme.dark : mobileTheme.light;

  const [tab, setTab] = useState<'works' | 'talks'>('works');
  const [selectedTalk, setSelectedTalk] = useState<TalkDTO | null>(null);

  const { data: works = MOBILE_WORKS } = useQuery({
    queryKey: ['mobileWorks'],
    queryFn: () => mobileApi.listWorks(),
    initialData: MOBILE_WORKS,
  });

  const { data: talks = MOBILE_TALKS } = useQuery({
    queryKey: ['mobileTalks'],
    queryFn: () => mobileApi.listTalks(),
    initialData: MOBILE_TALKS,
  });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: c.bgBase }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.eyebrow, { color: c.accentLight }]}>SERIES · BOOKS · SHORTS · VIDEO</Text>
        <Text style={[styles.title, { color: c.textPrimary }]}>The Corpus</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          {works.length} curated volumes &amp; {talks.length} recorded discourses — offline-ready.
        </Text>

        <View style={styles.segmentRow}>
          <Pressable
            onPress={() => setTab('works')}
            style={[
              styles.segmentBtn,
              {
                borderColor: tab === 'works' ? c.accentPrimary : c.borderSubtle,
                backgroundColor: tab === 'works' ? c.accentPrimary : c.bgSurface,
              },
            ]}
          >
            <Text style={{ color: tab === 'works' ? '#FFFFFF' : c.textSecondary, fontSize: 12, fontWeight: '700' }}>
              Works &amp; Books ({works.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('talks')}
            style={[
              styles.segmentBtn,
              {
                borderColor: tab === 'talks' ? c.accentPrimary : c.borderSubtle,
                backgroundColor: tab === 'talks' ? c.accentPrimary : c.bgSurface,
              },
            ]}
          >
            <Text style={{ color: tab === 'talks' ? '#FFFFFF' : c.textSecondary, fontSize: 12, fontWeight: '700' }}>
              Talks &amp; Video ({talks.length})
            </Text>
          </Pressable>
        </View>

        {tab === 'works'
          ? works.map((w, idx) => (
              <FadeInCard
                key={w.id}
                delay={Math.min(idx * 45, 220)}
                style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}
              >
                <View style={styles.between}>
                  <Text style={[styles.eyebrow, { color: c.accentLight }]}>
                    {w.kind.toUpperCase()} · {w.year ?? '1984'} · {w.language.toUpperCase()}
                  </Text>
                  <BookOpen color={c.accentLight} size={15} />
                </View>
                <Text style={[styles.cardTitle, { color: c.textPrimary }]}>{w.title}</Text>
                <Text style={[styles.body, { color: c.textSecondary }]}>
                  {w.subtitle || w.description}
                </Text>
                {w.central_idea_body && (
                  <Text style={[styles.meta, { color: c.textMuted }]}>“{w.central_idea_body}”</Text>
                )}
              </FadeInCard>
            ))
          : talks.map((t, idx) => (
              <FadeInCard
                key={t.id}
                delay={Math.min(idx * 45, 220)}
                onPress={() => setSelectedTalk(t)}
                style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}
              >
                <View style={styles.between}>
                  <Text style={[styles.eyebrow, { color: c.accentLight }]}>
                    {Math.round(t.duration_sec / 60)} MIN · {t.language.toUpperCase()}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {t.audio_url && <Headphones color={c.accentLight} size={15} />}
                    {t.video_url && <Film color={c.accentLight} size={15} />}
                  </View>
                </View>
                <Text style={[styles.cardTitle, { color: c.textPrimary }]}>{t.title}</Text>
                <Text style={[styles.body, { color: c.textSecondary }]} numberOfLines={2}>
                  {t.summary}
                </Text>
                <Text style={[styles.meta, { color: c.accentLight }]}>Tap to read chapters →</Text>
              </FadeInCard>
            ))}
      </ScrollView>

      {/* Talk Detail Modal */}
      <Modal
        visible={Boolean(selectedTalk)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedTalk(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.bgBase, borderColor: c.borderSubtle }]}>
            <View style={[styles.between, { marginBottom: 10 }]}>
              <Text style={[styles.eyebrow, { color: c.accentLight }]}>
                {selectedTalk?.work_title || 'OSHO DISCOURSE'}
              </Text>
              <Pressable onPress={() => setSelectedTalk(null)}>
                <X color={c.textPrimary} size={22} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              <Text style={[styles.title, { color: c.textPrimary, fontSize: 24 }]}>
                {selectedTalk?.title}
              </Text>
              <Text style={[styles.body, { color: c.textSecondary }]}>{selectedTalk?.summary}</Text>
              {selectedTalk?.central_idea_body && (
                <View style={[styles.highlightBox, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}>
                  <Text style={[styles.eyebrow, { color: c.accentLight }]}>CENTRAL INSIGHT</Text>
                  <Text style={[styles.body, { color: c.textPrimary, marginTop: 4 }]}>
                    {selectedTalk.central_idea_body}
                  </Text>
                </View>
              )}
              {selectedTalk?.chapters && selectedTalk.chapters.length > 0 && (
                <View style={{ gap: 8, marginTop: 6 }}>
                  <Text style={[styles.eyebrow, { color: c.accentLight }]}>CHAPTERS</Text>
                  {selectedTalk.chapters.map((ch) => (
                    <View
                      key={ch.order}
                      style={[styles.chapterRow, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}
                    >
                      <Text style={{ color: c.textPrimary, fontSize: 14, fontWeight: '600' }}>
                        {ch.order}. {ch.title}
                      </Text>
                      <Text style={{ color: c.textMuted, fontSize: 12 }}>
                        {Math.round(ch.duration_sec / 60)} min
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 115, gap: 14 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 30, fontWeight: '700' },
  subtitle: { fontSize: 13 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  segmentRow: { flexDirection: 'row', gap: 10 },
  segmentBtn: { flex: 1, borderRadius: 9999, borderWidth: 1, paddingVertical: 10, alignItems: 'center' },
  cardTitle: { fontSize: 19, fontWeight: '600' },
  body: { fontSize: 13, lineHeight: 20 },
  meta: { fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    maxHeight: '80%',
  },
  highlightBox: { borderRadius: 14, borderWidth: 1, padding: 14 },
  chapterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
});
