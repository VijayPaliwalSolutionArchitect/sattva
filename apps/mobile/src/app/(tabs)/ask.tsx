import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { mobileTheme } from '@/theme';

const c = mobileTheme.dark;

export default function AskScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Sattva Companion</Text>
        <Text style={styles.eyebrow}>● GROUNDED IN OSHO'S TALKS</Text>
        <View style={styles.bubble}>
          <Text style={styles.bubbleText}>
            Ask me anything about Osho's vision — I answer only from his recorded talks, always with cited sources.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bgBase },
  container: { flex: 1, padding: 20, gap: 12 },
  title: { color: c.textPrimary, fontSize: 26, fontWeight: '600' },
  eyebrow: { color: c.accentLight, fontSize: 11, fontWeight: '600', letterSpacing: 1 },
  bubble: {
    backgroundColor: c.bgSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.borderSubtle,
    padding: 18,
    marginTop: 8,
  },
  bubbleText: { color: c.textPrimary, fontSize: 16, lineHeight: 24 },
});
