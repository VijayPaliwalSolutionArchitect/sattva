import { useRouter } from 'expo-router';
import { ArrowLeft, Droplet, Flame, Server, ShieldCheck } from 'lucide-react-native';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { themeMode, toggleTheme } = useMobileStore();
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
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>SETTINGS</Text>
          <View style={{ width: 38 }} />
        </View>

        <Text style={[styles.title, { color: c.textPrimary }]}>App Settings</Text>

        <FadeInCard style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>APPEARANCE</Text>
          <View style={[styles.between, { marginTop: 4 }]}>
            <View>
              <Text style={{ color: c.textPrimary, fontSize: 16, fontWeight: '600' }}>
                {themeMode === 'dark' ? 'Azure Sanctuary' : 'Amber Sanctuary'}
              </Text>
              <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                Tap to switch between Azure and Amber
              </Text>
            </View>
            <Pressable
              onPress={toggleTheme}
              style={[styles.pillBtn, { backgroundColor: c.accentPrimary }]}
            >
              {themeMode === 'dark' ? <Flame color="#FFFFFF" size={16} /> : <Droplet color="#FFFFFF" size={16} />}
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                {themeMode === 'dark' ? 'Switch to Amber' : 'Switch to Azure'}
              </Text>
            </Pressable>
          </View>
        </FadeInCard>

        <FadeInCard style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
          <View style={styles.between}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>PLATFORM &amp; ENDPOINTS</Text>
            <Server color={c.accentLight} size={16} />
          </View>
          <Text style={{ color: c.textPrimary, fontSize: 14, fontWeight: '600', marginTop: 4 }}>
            Sattva Mobile · v1.0.0 (Expo SDK 52)
          </Text>
          <Text style={{ color: c.textMuted, fontSize: 12 }}>
            API: {process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.1.22:8000 (with offline fallback)'}
          </Text>
          <Text style={{ color: c.textMuted, fontSize: 12 }}>
            AI RAG: {process.env.EXPO_PUBLIC_AI_BASE_URL || 'http://192.168.1.22:8001'}
          </Text>
        </FadeInCard>

        <FadeInCard style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
          <View style={styles.between}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>PRIVACY &amp; DATA SAFETY</Text>
            <ShieldCheck color={c.accentLight} size={16} />
          </View>
          <Text style={{ color: c.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 4 }}>
            Sattva v1 runs in guest-only mode with zero ads or tracking. Bookmarks and journal notes stay on your device; questions sent to Ask Companion are processed by our server solely to return cited passages.
          </Text>
          <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 4 }}>
            Contact / Data Erasure: support@shivamitai.com
          </Text>
          <Pressable
            onPress={() => Linking.openURL('https://sattva.shivamitai.com/privacy')}
            style={{ marginTop: 6 }}
          >
            <Text style={{ color: c.accentLight, fontSize: 12, fontWeight: '700' }}>
              Read Full Privacy Policy →
            </Text>
          </Pressable>
        </FadeInCard>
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
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pillBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 9999, paddingHorizontal: 14, paddingVertical: 8 },
});
