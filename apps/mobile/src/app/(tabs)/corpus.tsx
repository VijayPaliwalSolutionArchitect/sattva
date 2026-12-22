import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileTheme } from '@/theme';

const c = mobileTheme.dark;

export default function CorpusScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>The Corpus</Text>
        <Text style={styles.subtitle}>Series, books, and Q&amp;A compilations — offline-ready.</Text>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>TEN-TALK SERIES · 1984</Text>
          <Text style={styles.cardTitle}>From Death to Deathlessness</Text>
          <Text style={styles.meta}>The journey beyond fear · 10 talks</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bgBase },
  container: { padding: 20, paddingBottom: 110, gap: 14 },
  title: { color: c.textPrimary, fontSize: 30, fontWeight: '600' },
  subtitle: { color: c.textMuted, fontSize: 14 },
  card: {
    backgroundColor: c.bgSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.borderSubtle,
    padding: 18,
    gap: 6,
  },
  eyebrow: { color: c.accentLight, fontSize: 11, fontWeight: '600', letterSpacing: 1 },
  cardTitle: { color: c.textPrimary, fontSize: 19, fontWeight: '600' },
  meta: { color: c.textMuted, fontSize: 12 },
});
