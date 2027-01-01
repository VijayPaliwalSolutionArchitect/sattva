import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Bookmark,
  BookOpen,
  Compass,
  Droplet,
  Flame,
  Headphones,
  Layers,
  Menu,
  Radio,
  Share2,
  Sparkles,
  X,
} from 'lucide-react-native';
import { Image, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { MOBILE_MEDITATIONS, MOBILE_QUOTES, MOBILE_RADIO_CHANNELS, MOBILE_TALKS } from '@/data/corpus';
import { mobileApi } from '@/services/api';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

const MOODS = [
  { id: 'restless', label: 'Restless', tip: 'Try 5-stage OSHO Dynamic or The Art of Dying.' },
  { id: 'clarity', label: 'Seeking Clarity', tip: 'Open Ask Companion for grounded wisdom.' },
  { id: 'love', label: 'Heart & Love', tip: 'Read Love Beyond Jealousy from The Book of Woman.' },
  { id: 'silence', label: 'Deep Silence', tip: 'Tune into Sattva Radio: Evening Silence.' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { themeMode, toggleTheme, savedQuoteIds, toggleSaveQuote, completedPathDays, togglePathDay } =
    useMobileStore();
  const c = themeMode === 'dark' ? mobileTheme.dark : mobileTheme.light;

  const [selectedMood, setSelectedMood] = useState<(typeof MOODS)[number] | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [meditateOpen, setMeditateOpen] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [activeRadio, setActiveRadio] = useState<string | null>(null);

  const { data: dailyQuote } = useQuery({
    queryKey: ['mobileDailyQuote'],
    queryFn: () => mobileApi.getDailyQuote('en'),
    initialData: MOBILE_QUOTES[0],
  });

  const { data: dailyTalk } = useQuery({
    queryKey: ['mobileDailyTalk'],
    queryFn: () => mobileApi.getDailyTalk('en'),
    initialData: MOBILE_TALKS[0],
  });

  const { data: talks } = useQuery({
    queryKey: ['mobileHomeTalks'],
    queryFn: () => mobileApi.listTalks(),
    initialData: MOBILE_TALKS,
  });

  const isSaved = dailyQuote ? savedQuoteIds.includes(dailyQuote.id) : false;

  const handleShareQuote = async () => {
    if (!dailyQuote) return;
    await Share.share({
      message: `“${dailyQuote.text}”\n— ${dailyQuote.attribution ?? 'OSHO'}\n\nShared from Sattva`,
    });
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: c.bgBase }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Image
              source={require('../../../assets/icon.png')}
              style={[styles.brandIcon, { borderColor: c.borderSubtle }]}
            />
            <View>
              <Text style={[styles.eyebrow, { color: c.accentLight }]}>OSHO WISDOM · FREE FOR ALL</Text>
              <Text style={[styles.title, { color: c.textPrimary }]}>
                Sattva<Text style={{ color: c.accentPrimary }}>.</Text>
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={toggleTheme}
              style={[styles.themePill, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}
            >
              {themeMode === 'dark' ? (
                <>
                  <Flame color={c.accentLight} size={15} />
                  <Text style={{ color: c.textPrimary, fontSize: 12, fontWeight: '600' }}>Amber</Text>
                </>
              ) : (
                <>
                  <Droplet color={c.accentLight} size={15} />
                  <Text style={{ color: c.textPrimary, fontSize: 12, fontWeight: '600' }}>Azure</Text>
                </>
              )}
            </Pressable>
            <Pressable
              onPress={() => setMenuOpen(true)}
              style={[styles.iconBtn, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}
            >
              <Menu color={c.textPrimary} size={18} />
            </Pressable>
          </View>
        </View>

        {/* Live Sanctuary Stats Strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsRow}>
          {[
            { value: '100+', label: 'Verified Quotes' },
            { value: '40', label: 'Themes' },
            { value: '7', label: 'Languages' },
            { value: '3', label: 'Radio Channels' },
          ].map((stat) => (
            <View
              key={stat.label}
              style={[styles.statPill, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}
            >
              <Text style={{ color: c.accentLight, fontSize: 13, fontWeight: '700' }}>{stat.value}</Text>
              <Text style={{ color: c.textSecondary, fontSize: 11 }}>{stat.label}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Mood Check-In Pills */}
        <FadeInCard delay={40} style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>HOW ARE YOU FEELING TODAY?</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.moodRow}>
            {MOODS.map((m) => {
              const active = selectedMood?.id === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setSelectedMood(active ? null : m)}
                  style={[
                    styles.pillChip,
                    {
                      borderColor: active ? c.accentPrimary : c.borderSubtle,
                      backgroundColor: active ? c.accentPrimary : c.bgBase,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : c.textSecondary, fontSize: 12, fontWeight: '600' }}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {selectedMood && (
            <Text style={[styles.cardBody, { color: c.textSecondary, marginTop: 4 }]}>
              {selectedMood.tip}
            </Text>
          )}
        </FadeInCard>

        {/* Hero Quote of the Day */}
        <FadeInCard
          delay={80}
          style={[
            styles.heroCard,
            { backgroundColor: c.accentDeep, borderColor: c.borderSubtle },
          ]}
        >
          <View style={styles.between}>
            <Text style={styles.pill}>● QUOTE OF THE DAY</Text>
            <Text style={styles.quoteNum}>N° {dailyQuote?.quote_number ?? 254}</Text>
          </View>
          <Text style={styles.quote}>“{dailyQuote?.text}”</Text>
          <Text style={styles.attribution}>— {dailyQuote?.attribution ?? 'OSHO'}</Text>
          <View style={styles.heroActions}>
            <Pressable
              onPress={() => dailyQuote && toggleSaveQuote(dailyQuote.id)}
              style={styles.heroBtn}
            >
              <Bookmark color="#FFFFFF" size={16} fill={isSaved ? '#FFFFFF' : 'none'} />
              <Text style={styles.heroBtnText}>{isSaved ? 'Saved' : 'Save'}</Text>
            </Pressable>
            <Pressable onPress={handleShareQuote} style={styles.heroBtn}>
              <Share2 color="#FFFFFF" size={16} />
              <Text style={styles.heroBtnText}>Share</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/(tabs)/ask')} style={styles.heroBtn}>
              <Sparkles color="#FFFFFF" size={16} />
              <Text style={styles.heroBtnText}>Ask</Text>
            </Pressable>
          </View>
        </FadeInCard>

        {/* Today's Talk */}
        <FadeInCard
          delay={120}
          onPress={() => router.push(`/talk/${dailyTalk?.id ?? 'talk-art-of-dying'}`)}
          style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}
        >
          <View style={styles.between}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>
              TODAY'S TALK · {Math.round((dailyTalk?.duration_sec ?? 2520) / 60)} MIN ·{' '}
              {(dailyTalk?.language ?? 'en').toUpperCase()}
            </Text>
            <Headphones color={c.accentLight} size={16} />
          </View>
          <Text style={[styles.cardTitle, { color: c.textPrimary }]}>{dailyTalk?.title}</Text>
          <Text style={[styles.cardBody, { color: c.textSecondary }]} numberOfLines={2}>
            {dailyTalk?.summary}
          </Text>
        </FadeInCard>

        {/* Bento Row: Meditate + Radio */}
        <View style={styles.row}>
          <FadeInCard
            delay={160}
            onPress={() => router.push('/meditations')}
            style={[styles.half, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}
          >
            <Compass color={c.accentLight} size={20} />
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>MEDITATE</Text>
            <Text style={[styles.cardTitle, { color: c.textPrimary, fontSize: 16 }]}>OSHO Dynamic</Text>
            <Text style={[styles.cardBody, { color: c.textMuted }]}>4 practices →</Text>
          </FadeInCard>

          <FadeInCard
            delay={200}
            onPress={() => router.push('/radio')}
            style={[styles.half, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}
          >
            <Radio color={c.accentLight} size={20} />
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>SATTVA RADIO</Text>
            <Text style={[styles.cardTitle, { color: c.textPrimary, fontSize: 16 }]}>
              {activeRadio ? 'Playing Live' : '3 Channels'}
            </Text>
            <Text style={[styles.cardBody, { color: c.textMuted }]}>Tune in →</Text>
          </FadeInCard>
        </View>

        {/* 7-Day Path Progress */}
        <FadeInCard
          delay={240}
          onPress={() => router.push('/paths')}
          style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}
        >
          <View style={styles.between}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>SATTVA PATHS · 7 DAYS BEYOND FEAR</Text>
            <Flame color={c.accentLight} size={16} />
          </View>
          <Text style={[styles.cardBody, { color: c.textSecondary }]}>
            {completedPathDays.length}/7 days completed · Tap a day to mark practice:
          </Text>
          <View style={styles.daysRow}>
            {[1, 2, 3, 4, 5, 6, 7].map((day) => {
              const done = completedPathDays.includes(day);
              return (
                <Pressable
                  key={day}
                  onPress={() => togglePathDay(day)}
                  style={[
                    styles.dayDot,
                    {
                      backgroundColor: done ? c.accentPrimary : c.bgBase,
                      borderColor: done ? c.accentPrimary : c.borderSubtle,
                    },
                  ]}
                >
                  <Text style={{ color: done ? '#FFFFFF' : c.textSecondary, fontSize: 12, fontWeight: '700' }}>
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FadeInCard>

        {/* Media & Video Shorts Strip */}
        <FadeInCard delay={280} style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
          <View style={styles.between}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>
              DISCOURSES &amp; MEDIA ({talks.length})
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/corpus')}>
              <Text style={{ color: c.accentLight, fontSize: 12, fontWeight: '600' }}>See All →</Text>
            </Pressable>
          </View>
          {talks.slice(0, 3).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/talk/${item.id}`)}
              style={[styles.mediaRow, { borderColor: c.borderSubtle }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.textPrimary, fontSize: 14, fontWeight: '600' }}>{item.title}</Text>
                <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                  {Math.round(item.duration_sec / 60)} min · {item.video_url ? 'Video + Audio' : 'Audio + Text'}
                </Text>
              </View>
              <BookOpen color={c.accentLight} size={16} />
            </Pressable>
          ))}
        </FadeInCard>
      </ScrollView>

      {/* Full Mobile Navigation Drawer Modal */}
      <Modal visible={menuOpen} animationType="slide" transparent onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.drawerSheet, { backgroundColor: c.bgBase, borderColor: c.borderSubtle }]}>
            <View style={[styles.between, { marginBottom: 16 }]}>
              <Text style={[styles.title, { color: c.textPrimary, fontSize: 24 }]}>
                Sattva<Text style={{ color: c.accentPrimary }}>.</Text> Menu
              </Text>
              <Pressable onPress={() => setMenuOpen(false)}>
                <X color={c.textPrimary} size={22} />
              </Pressable>
            </View>
            {[
              { title: 'Quote Archive', sub: '100+ quotes across 40 themes', icon: Layers, action: () => { setMenuOpen(false); router.push('/(tabs)/archive'); } },
              { title: 'Corpus & Video Shorts', sub: 'Books, talks & chapters', icon: BookOpen, action: () => { setMenuOpen(false); router.push('/(tabs)/corpus'); } },
              { title: 'Ask Companion', sub: 'Grounded AI Q&A with citations', icon: Sparkles, action: () => { setMenuOpen(false); router.push('/(tabs)/ask'); } },
              { title: 'Guided Meditations', sub: 'OSHO Dynamic, Kundalini & Timer', icon: Compass, action: () => { setMenuOpen(false); router.push('/meditations'); } },
              { title: 'Sattva Radio', sub: '3 ambient contemplation channels', icon: Radio, action: () => { setMenuOpen(false); router.push('/radio'); } },
              { title: 'Sattva Paths', sub: '7 Days Beyond Fear tracker', icon: Flame, action: () => { setMenuOpen(false); router.push('/paths'); } },
              { title: 'Saved & Journal', sub: 'Your bookmarks & private reflections', icon: Bookmark, action: () => { setMenuOpen(false); router.push('/(tabs)/saved'); } },
              { title: 'App Settings', sub: 'Theme, API endpoints & version', icon: Layers, action: () => { setMenuOpen(false); router.push('/settings'); } },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.title}
                  onPress={item.action}
                  style={[styles.drawerItem, { borderColor: c.borderSubtle, backgroundColor: c.bgSurface, flexDirection: 'row', alignItems: 'center', gap: 12 }]}
                >
                  <Icon color={c.accentLight} size={18} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.textPrimary, fontSize: 14, fontWeight: '600' }}>{item.title}</Text>
                    <Text style={{ color: c.textMuted, fontSize: 11, marginTop: 2 }}>{item.sub}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* Meditations Modal */}
      <Modal visible={meditateOpen} animationType="fade" transparent onRequestClose={() => setMeditateOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.drawerSheet, { backgroundColor: c.bgBase, borderColor: c.borderSubtle }]}>
            <View style={[styles.between, { marginBottom: 12 }]}>
              <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Guided Meditations</Text>
              <Pressable onPress={() => setMeditateOpen(false)}>
                <X color={c.textPrimary} size={22} />
              </Pressable>
            </View>
            {MOBILE_MEDITATIONS.map((med) => (
              <View key={med.id} style={[styles.drawerItem, { borderColor: c.borderSubtle, backgroundColor: c.bgSurface }]}>
                <Text style={{ color: c.textPrimary, fontSize: 15, fontWeight: '600' }}>{med.title}</Text>
                <Text style={{ color: c.accentLight, fontSize: 12, marginTop: 2 }}>{med.duration}</Text>
                <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>{med.focus}</Text>
              </View>
            ))}
          </View>
        </View>
      </Modal>

      {/* Sattva Radio Modal */}
      <Modal visible={radioOpen} animationType="fade" transparent onRequestClose={() => setRadioOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.drawerSheet, { backgroundColor: c.bgBase, borderColor: c.borderSubtle }]}>
            <View style={[styles.between, { marginBottom: 12 }]}>
              <Text style={[styles.cardTitle, { color: c.textPrimary }]}>Sattva Radio</Text>
              <Pressable onPress={() => setRadioOpen(false)}>
                <X color={c.textPrimary} size={22} />
              </Pressable>
            </View>
            {MOBILE_RADIO_CHANNELS.map((ch) => {
              const isPlaying = activeRadio === ch.id;
              return (
                <Pressable
                  key={ch.id}
                  onPress={() => setActiveRadio(isPlaying ? null : ch.id)}
                  style={[
                    styles.drawerItem,
                    {
                      borderColor: isPlaying ? c.accentPrimary : c.borderSubtle,
                      backgroundColor: c.bgSurface,
                    },
                  ]}
                >
                  <View style={styles.between}>
                    <Text style={{ color: c.textPrimary, fontSize: 15, fontWeight: '600' }}>{ch.title}</Text>
                    <Text style={{ color: c.accentLight, fontSize: 12, fontWeight: '700' }}>
                      {isPlaying ? '● PLAYING' : 'TUNE IN'}
                    </Text>
                  </View>
                  <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 4 }}>
                    {ch.mood} · {ch.streamLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 115, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandIcon: { width: 42, height: 42, borderRadius: 12, borderWidth: 1 },
  statsRow: { gap: 8, paddingVertical: 2 },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  headerActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  themePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  title: { fontSize: 30, fontWeight: '700', marginTop: 2 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  moodRow: { gap: 8, paddingVertical: 4 },
  pillChip: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  heroCard: { borderRadius: 22, borderWidth: 1, padding: 22, gap: 12 },
  pill: { color: '#E6F2FF', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  quoteNum: { color: '#C9DDF5', fontSize: 11, fontWeight: '600' },
  quote: { color: '#FFFFFF', fontSize: 22, lineHeight: 32, fontStyle: 'italic' },
  attribution: { color: '#C9DDF5', fontSize: 11, letterSpacing: 1 },
  heroActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9999,
  },
  heroBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  cardTitle: { fontSize: 19, fontWeight: '600' },
  cardBody: { fontSize: 13, lineHeight: 19 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  dayDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  drawerSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 10,
    maxHeight: '85%',
  },
  drawerItem: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
});
