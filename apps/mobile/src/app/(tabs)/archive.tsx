import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CURATED_THEMES } from '@sattva/shared';
import { Bookmark, Search, Share2 } from 'lucide-react-native';
import { FlatList, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { MOBILE_QUOTES } from '@/data/corpus';
import { mobileApi } from '@/services/api';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function ArchiveScreen() {
  const { themeMode, savedQuoteIds, toggleSaveQuote } = useMobileStore();
  const c = themeMode === 'dark' ? mobileTheme.dark : mobileTheme.light;

  const [query, setQuery] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<string>('');

  const { data: quotes = MOBILE_QUOTES } = useQuery({
    queryKey: ['mobileQuotes', query, selectedTheme],
    queryFn: () => mobileApi.listQuotes(query.trim() || undefined, selectedTheme || undefined),
    initialData: MOBILE_QUOTES,
  });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: c.bgBase }]}>
      <FlatList
        data={quotes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>WISDOM ARCHIVE</Text>
            <Text style={[styles.title, { color: c.textPrimary }]}>The Archive</Text>
            <Text style={[styles.subtitle, { color: c.textMuted }]}>
              {quotes.length} verified quotes across 40 themes — searchable, savable, yours.
            </Text>

            <View style={[styles.searchBox, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}>
              <Search color={c.accentLight} size={16} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search quotes, works, or themes..."
                placeholderTextColor={c.textMuted}
                style={[styles.searchInput, { color: c.textPrimary }]}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Pressable
                onPress={() => setSelectedTheme('')}
                style={[
                  styles.chip,
                  {
                    borderColor: selectedTheme === '' ? c.accentPrimary : c.borderSubtle,
                    backgroundColor: selectedTheme === '' ? c.accentPrimary : 'transparent',
                  },
                ]}
              >
                <Text style={{ color: selectedTheme === '' ? '#FFFFFF' : c.textSecondary, fontSize: 12 }}>
                  All Themes
                </Text>
              </Pressable>
              {CURATED_THEMES.map((t) => {
                const active = selectedTheme === t.slug;
                return (
                  <Pressable
                    key={t.slug}
                    onPress={() => setSelectedTheme(active ? '' : t.slug)}
                    style={[
                      styles.chip,
                      {
                        borderColor: active ? c.accentPrimary : c.borderSubtle,
                        backgroundColor: active ? c.accentPrimary : 'transparent',
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : c.textSecondary, fontSize: 12 }}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item, index }) => {
          const isSaved = savedQuoteIds.includes(item.id);
          return (
            <FadeInCard
              delay={Math.min(index * 40, 240)}
              style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}
            >
              <Text style={[styles.eyebrow, { color: c.accentLight }]}>
                ● {(item.themes[0] || 'wisdom').toUpperCase()} · N° {item.quote_number}
              </Text>
              <Text style={[styles.quote, { color: c.textPrimary }]}>“{item.text}”</Text>
              <View style={styles.footerRow}>
                <Text style={[styles.meta, { color: c.textMuted }]}>
                  {item.attribution || 'OSHO Discourse'}
                </Text>
                <View style={styles.actions}>
                  <Pressable onPress={() => toggleSaveQuote(item.id)} style={styles.actionBtn}>
                    <Bookmark
                      color={c.accentLight}
                      size={16}
                      fill={isSaved ? c.accentLight : 'none'}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      Share.share({ message: `“${item.text}”\n— ${item.attribution || 'OSHO'}` })
                    }
                    style={styles.actionBtn}
                  >
                    <Share2 color={c.textSecondary} size={16} />
                  </Pressable>
                </View>
              </View>
            </FadeInCard>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 115, gap: 12 },
  headerBlock: { gap: 10, marginBottom: 4 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 30, fontWeight: '700' },
  subtitle: { fontSize: 13 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  chips: { gap: 8, paddingVertical: 4 },
  chip: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  quote: { fontSize: 17, lineHeight: 26, fontStyle: 'italic' },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  meta: { fontSize: 12, flex: 1 },
  actions: { flexDirection: 'row', gap: 12 },
  actionBtn: { padding: 4 },
});
