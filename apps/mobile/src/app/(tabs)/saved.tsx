import { useState } from 'react';
import { Bookmark, Feather, Plus } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { MOBILE_QUOTES } from '@/data/corpus';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function SavedScreen() {
  const { themeMode, savedQuoteIds, toggleSaveQuote, journalNotes, addJournalNote } =
    useMobileStore();
  const c = themeMode === 'dark' ? mobileTheme.dark : mobileTheme.light;

  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const savedQuotes = MOBILE_QUOTES.filter((q) => savedQuoteIds.includes(q.id));

  const handleAddNote = () => {
    if (!noteTitle.trim() || !noteBody.trim()) return;
    addJournalNote(noteTitle.trim(), noteBody.trim());
    setNoteTitle('');
    setNoteBody('');
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: c.bgBase }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.eyebrow, { color: c.accentLight }]}>COLLECTION &amp; JOURNAL</Text>
        <Text style={[styles.title, { color: c.textPrimary }]}>Your Collection</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>
          {savedQuotes.length} saved quote(s) &amp; {journalNotes.length} private contemplation note(s).
        </Text>

        {/* Saved Quotes */}
        {savedQuotes.map((q, idx) => (
          <FadeInCard
            key={q.id}
            delay={Math.min(idx * 40, 200)}
            style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}
          >
            <View style={styles.between}>
              <Text style={[styles.eyebrow, { color: c.accentLight }]}>
                ● {(q.themes[0] || 'wisdom').toUpperCase()}
              </Text>
              <Pressable onPress={() => toggleSaveQuote(q.id)}>
                <Bookmark color={c.accentLight} size={16} fill={c.accentLight} />
              </Pressable>
            </View>
            <Text style={[styles.quote, { color: c.textPrimary }]}>“{q.text}”</Text>
            <Text style={[styles.meta, { color: c.textMuted }]}>{q.attribution}</Text>
          </FadeInCard>
        ))}

        {/* Private Contemplation Journal */}
        <FadeInCard delay={120} style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
          <View style={styles.between}>
            <Text style={[styles.eyebrow, { color: c.accentLight }]}>CONTEMPLATION JOURNAL</Text>
            <Feather color={c.accentLight} size={15} />
          </View>
          <TextInput
            value={noteTitle}
            onChangeText={setNoteTitle}
            placeholder="Reflection title..."
            placeholderTextColor={c.textMuted}
            style={[styles.input, { color: c.textPrimary, borderColor: c.borderSubtle, backgroundColor: c.bgBase }]}
          />
          <TextInput
            value={noteBody}
            onChangeText={setNoteBody}
            placeholder="Write a quiet reflection..."
            placeholderTextColor={c.textMuted}
            multiline
            style={[
              styles.input,
              {
                color: c.textPrimary,
                borderColor: c.borderSubtle,
                backgroundColor: c.bgBase,
                minHeight: 72,
                textAlignVertical: 'top',
              },
            ]}
          />
          <Pressable
            onPress={handleAddNote}
            style={[styles.addBtn, { backgroundColor: c.accentPrimary }]}
          >
            <Plus color="#FFFFFF" size={16} />
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>Save Reflection</Text>
          </Pressable>
        </FadeInCard>

        {journalNotes.map((n) => (
          <FadeInCard key={n.id} style={{ backgroundColor: c.bgSurface, borderColor: c.borderSubtle }}>
            <View style={styles.between}>
              <Text style={{ color: c.textPrimary, fontSize: 16, fontWeight: '600' }}>{n.title}</Text>
              <Text style={{ color: c.textMuted, fontSize: 11 }}>{n.createdAt}</Text>
            </View>
            <Text style={{ color: c.textSecondary, fontSize: 13, lineHeight: 19 }}>{n.body}</Text>
          </FadeInCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 115, gap: 14 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 30, fontWeight: '700' },
  subtitle: { fontSize: 13 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quote: { fontSize: 17, lineHeight: 26, fontStyle: 'italic' },
  meta: { fontSize: 12 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    paddingVertical: 11,
  },
});
