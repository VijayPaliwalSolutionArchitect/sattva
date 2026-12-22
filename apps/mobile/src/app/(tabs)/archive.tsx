import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CURATED_THEMES } from '@sattva/shared';
import { mobileTheme } from '@/theme';

const c = mobileTheme.dark;

export default function ArchiveScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>The Archive</Text>
        <Text style={styles.subtitle}>5,000+ quotes and every talk — searchable, savable, yours.</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {CURATED_THEMES.slice(0, 10).map((t, idx) => (
            <View key={t.slug} style={[styles.chip, idx === 0 && styles.chipActive]}>
              <Text style={[styles.chipText, idx === 0 && styles.chipTextActive]}>{t.label}</Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.card}>
          <Text style={styles.eyebrow}>● LOVE &amp; FREEDOM</Text>
          <Text style={styles.quote}>
            “If you love a flower, don't pick it up. Because if you pick it up it dies and it ceases to be what you love.”
          </Text>
          <Text style={styles.meta}>The Book of Woman · 1996</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bgBase },
  container: { padding: 20, paddingBottom: 110, gap: 16 },
  title: { color: c.textPrimary, fontSize: 30, fontWeight: '600' },
  subtitle: { color: c.textMuted, fontSize: 14 },
  chips: { gap: 8, paddingVertical: 4 },
  chip: {
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: c.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: c.accentPrimary, borderColor: c.accentPrimary },
  chipText: { color: c.textSecondary, fontSize: 12, fontWeight: '500' },
  chipTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: c.bgSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.borderSubtle,
    padding: 18,
    gap: 10,
  },
  eyebrow: { color: c.accentLight, fontSize: 11, fontWeight: '600', letterSpacing: 1 },
  quote: { color: c.textPrimary, fontSize: 18, lineHeight: 27 },
  meta: { color: c.textMuted, fontSize: 12 },
});
