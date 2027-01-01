import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ArrowLeft, Pause, Play, Radio, RotateCcw } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { MOBILE_RADIO_CHANNELS } from '@/data/corpus';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function RadioScreen() {
  const router = useRouter();
  const themeMode = useMobileStore((s) => s.themeMode);
  const c = themeMode === 'dark' ? mobileTheme.azure : mobileTheme.amber;
  const [activeId, setActiveId] = useState<string>(MOBILE_RADIO_CHANNELS[0]!.id);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(10 * 60);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;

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
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>STILLNESS SESSIONS</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={[styles.title, { color: c.textPrimary }]}>Contemplation Rooms</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          Silent timed contemplation rooms for morning, evening, and deep rest.
        </Text>

        <FadeInCard style={{ backgroundColor: c.accentDeep, borderColor: c.borderSubtle, alignItems: 'center', paddingVertical: 22 }}>
          <Text style={styles.timerLabel}>
            {MOBILE_RADIO_CHANNELS.find((ch) => ch.id === activeId)?.title}
          </Text>
          <Text style={styles.timerDigits}>
            {String(mins).padStart(2, '0')}:{String(rem).padStart(2, '0')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 10 }}>
            <Pressable onPress={() => setRunning((r) => !r)} style={styles.primaryBtn}>
              {running ? <Pause color="#0A1626" size={16} /> : <Play color="#0A1626" size={16} />}
              <Text style={styles.primaryBtnText}>{running ? 'Pause' : 'Start Session'}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setRunning(false);
                setSeconds(10 * 60);
              }}
              style={styles.ghostBtn}
            >
              <RotateCcw color="#FFFFFF" size={16} />
            </Pressable>
          </View>
        </FadeInCard>

        {MOBILE_RADIO_CHANNELS.map((ch, idx) => {
          const selected = activeId === ch.id;
          return (
            <FadeInCard
              key={ch.id}
              delay={idx * 45}
              onPress={() => {
                setActiveId(ch.id);
                setRunning(false);
                setSeconds(10 * 60);
              }}
              style={{
                backgroundColor: c.bgSurface,
                borderColor: selected ? c.accentPrimary : c.borderSubtle,
              }}
            >
              <View style={styles.between}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Radio color={selected ? c.accentLight : c.textMuted} size={20} />
                  <View>
                    <Text style={{ color: c.textPrimary, fontSize: 17, fontWeight: '600' }}>
                      {ch.title}
                    </Text>
                    <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                      {ch.mood} · 10 min silent timer
                    </Text>
                  </View>
                </View>
                <Text style={{ color: c.accentLight, fontSize: 11, fontWeight: '700' }}>
                  {selected ? 'ACTIVE' : 'SELECT'}
                </Text>
              </View>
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
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timerLabel: { color: '#E6F2FF', fontSize: 13, fontWeight: '600' },
  timerDigits: { color: '#FFFFFF', fontSize: 42, fontWeight: '700', marginTop: 4 },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderRadius: 9999, paddingHorizontal: 18, paddingVertical: 10 },
  primaryBtnText: { color: '#0A1626', fontSize: 13, fontWeight: '700' },
  ghostBtn: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 9999, width: 40, height: 40 },
});
