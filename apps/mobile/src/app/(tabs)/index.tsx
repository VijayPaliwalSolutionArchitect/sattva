import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileTheme } from '@/theme';

const c = mobileTheme.dark;

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.eyebrow}>GOOD MORNING · SATTVA</Text>
        <Text style={styles.title}>
          Sattva<Text style={styles.accent}>.</Text>
        </Text>

        {/* Hero Quote Bento Card */}
        <View style={styles.heroCard}>
          <Text style={styles.pill}>● QUOTE OF THE DAY</Text>
          <Text style={styles.quote}>“Be — don't try to become. Acceptness is the door to your being.”</Text>
          <Text style={styles.attribution}>— OSHO · THE ART OF LIVING</Text>
        </View>

        {/* Today's Talk Card */}
        <View style={styles.card}>
          <Text style={styles.eyebrow}>TODAY'S TALK · 42 MIN · ENGLISH</Text>
          <Text style={styles.cardTitle}>The Art of Dying</Text>
          <Text style={styles.cardBody}>
            From Death to Deathlessness (1984) — Die to the past every moment.
          </Text>
        </View>

        {/* Bento Row: Meditate + Streak */}
        <View style={styles.row}>
          <View style={[styles.card, styles.half]}>
            <Text style={styles.eyebrow}>MEDITATE</Text>
            <Text style={styles.cardTitle}>OSHO Dynamic</Text>
            <Text style={styles.cardBody}>60 min · 5 stages</Text>
          </View>
          <View style={[styles.card, styles.half]}>
            <Text style={styles.eyebrow}>STREAK</Text>
            <Text style={styles.cardTitle}>12 Days</Text>
            <Text style={styles.cardBody}>Wisdom kept close</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bgBase },
  container: { padding: 20, paddingBottom: 110, gap: 16 },
  eyebrow: {
    color: c.accentLight,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: { color: c.textPrimary, fontSize: 32, fontWeight: '600', marginTop: 4 },
  accent: { color: c.accentPrimary },
  heroCard: {
    backgroundColor: c.accentDeep,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.borderSubtle,
    padding: 24,
    gap: 16,
  },
  pill: {
    color: '#E6F2FF',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  quote: { color: '#FFFFFF', fontSize: 24, lineHeight: 34, fontStyle: 'italic' },
  attribution: { color: '#C9DDF5', fontSize: 11, letterSpacing: 1 },
  card: {
    backgroundColor: c.bgSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.borderSubtle,
    padding: 18,
    gap: 6,
  },
  cardTitle: { color: c.textPrimary, fontSize: 19, fontWeight: '600' },
  cardBody: { color: c.textSecondary, fontSize: 13, lineHeight: 19 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
