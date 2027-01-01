import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ArrowLeft, Compass, Pause, Play, RotateCcw } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { MOBILE_MEDITATIONS } from '@/data/corpus';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function MeditationsScreen() {
  const router = useRouter();
  const themeMode = useMobileStore((s) => s.themeMode);
  const c = themeMode === 'dark' ? mobileTheme.azure : mobileTheme.amber;

  const [selectedId, setSelectedId] = useState(MOBILE_MEDITATIONS[0]!.id);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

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
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>MEDITATE</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={[styles.title, { color: c.textPrimary }]}>Guided Meditations</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          Active &amp; silent Osho meditation timers with gentle stage pacing.
        </Text>

        {/* Active Timer Card */}
        <FadeInCard style={{ backgroundColor: c.accentDeep, borderColor: c.borderSubtle, alignItems: 'center', paddingVertical: 28 }}>
          <Compass color="#FFFFFF" size={26} />
          <Text style={styles.timerValue}>
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </Text>
          <Text style={styles.timerSub}>
            {MOBILE_MEDITATIONS.find((m) => m.id === selectedId)?.title}
          </Text>
          <View style={styles.timerActions}>
            <Pressable onPress={() => setRunning((r) => !r)} style={styles.primaryBtn}>
              {running ? <Pause color="#0A1626" size={16} /> : <Play color="#0A1626" size={16} />}
              <Text style={styles.primaryBtnText}>{running ? 'Pause' : 'Start'}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setRunning(false);
                setSecondsLeft(15 * 60);
              }}
              style={styles.ghostBtn}
            >
              <RotateCcw color="#FFFFFF" size={16} />
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>Reset</Text>
            </Pressable>
          </View>
        </FadeInCard>

        {MOBILE_MEDITATIONS.map((med, idx) => {
          const active = selectedId === med.id;
          return (
            <FadeInCard
              key={med.id}
              delay={idx * 40}
              onPress={() => {
                setSelectedId(med.id);
                setRunning(false);
                setSecondsLeft(med.id === 'vipassana-gap' ? 20 * 60 : 15 * 60);
              }}
              style={{
                backgroundColor: c.bgSurface,
                borderColor: active ? c.accentPrimary : c.borderSubtle,
              }}
            >
              <Text style={[styles.eyebrow, { color: c.accentLight }]}>{med.duration}</Text>
              <Text style={[styles.cardTitle, { color: c.textPrimary }]}>{med.title}</Text>
              <Text style={{ color: c.textSecondary, fontSize: 13 }}>{med.focus}</Text>
            </FadeInCard>
          );
        })}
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
  title: { fontSize: 28, fontWeight: '700' },
  subtitle: { fontSize: 13 },
  timerValue: { color: '#FFFFFF', fontSize: 48, fontWeight: '700', marginTop: 8 },
  timerSub: { color: '#E6F2FF', fontSize: 13, marginBottom: 14 },
  timerActions: { flexDirection: 'row', gap: 12 },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderRadius: 9999, paddingHorizontal: 20, paddingVertical: 10 },
  primaryBtnText: { color: '#0A1626', fontSize: 13, fontWeight: '700' },
  ghostBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 9999, paddingHorizontal: 16, paddingVertical: 10 },
  cardTitle: { fontSize: 18, fontWeight: '600' },
});
