import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { mobileTheme } from '@/theme';

const c = mobileTheme.dark;

export default function SavedScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Your Collection</Text>
        <Text style={styles.subtitle}>Saved quotes, talks, and companion answers.</Text>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>● ACCEPTANCE</Text>
          <Text style={styles.quote}>
            “Be — don't try to become. Acceptness is the door to your being.”
          </Text>
          <Text style={styles.meta}>The Art of Living · 1981</Text>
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
    gap: 8,
  },
  eyebrow: { color: c.accentLight, fontSize: 11, fontWeight: '600', letterSpacing: 1 },
  quote: { color: c.textPrimary, fontSize: 18, lineHeight: 27 },
  meta: { color: c.textMuted, fontSize: 12 },
});
