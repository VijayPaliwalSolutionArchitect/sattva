import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, Flame } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

const PATH_DAYS = [
  { day: 1, title: 'Recognizing Fear as Unlived Life', prompt: 'Notice one moment today where hesitation is just old habit.' },
  { day: 2, title: 'Dying to Yesterday', prompt: 'Let go of one comparison or regret before sleep.' },
  { day: 3, title: 'Trusting the Unknown', prompt: 'Step into one small uncertainty with curiosity.' },
  { day: 4, title: 'The Gap Between Thoughts', prompt: 'Rest for 5 minutes watching the space between two breaths.' },
  { day: 5, title: 'Love Without Ownership', prompt: 'Appreciate someone freely without expecting anything back.' },
  { day: 6, title: 'Silence Amidst Noise', prompt: 'Listen to ambient sound without labeling it good or bad.' },
  { day: 7, title: 'Living Total Presence', prompt: 'Do one ordinary task today as if it were sacred.' },
];

export default function PathsScreen() {
  const router = useRouter();
  const { themeMode, completedPathDays, togglePathDay } = useMobileStore();
  const c = themeMode === 'dark' ? mobileTheme.azure : mobileTheme.amber;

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
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>SATTVA PATHS</Text>
          <View style={{ width: 38 }} />
        </View>

        <View style={styles.between}>
          <Text style={[styles.title, { color: c.textPrimary }]}>7 Days Beyond Fear</Text>
          <Flame color={c.accentLight} size={22} />
        </View>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          {completedPathDays.length} of 7 days completed — tap any day to toggle completion.
        </Text>

        {PATH_DAYS.map((item, idx) => {
          const done = completedPathDays.includes(item.day);
          return (
            <FadeInCard
              key={item.day}
              delay={idx * 35}
              onPress={() => togglePathDay(item.day)}
              style={{
                backgroundColor: c.bgSurface,
                borderColor: done ? c.accentPrimary : c.borderSubtle,
              }}
            >
              <View style={styles.between}>
                <Text style={[styles.eyebrow, { color: c.accentLight }]}>DAY {item.day}</Text>
                <CheckCircle2 color={done ? c.accentLight : c.textMuted} size={18} />
              </View>
              <Text style={{ color: c.textPrimary, fontSize: 17, fontWeight: '600' }}>{item.title}</Text>
              <Text style={{ color: c.textSecondary, fontSize: 13, lineHeight: 19 }}>{item.prompt}</Text>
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
});
