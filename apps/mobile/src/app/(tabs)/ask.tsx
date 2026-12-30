import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react-native';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeInCard } from '@/components/FadeInCard';
import { mobileApi } from '@/services/api';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: string[];
}

const SUGGESTED = [
  'What does Osho say about ambition?',
  'How does meditation dissolve the fear of death?',
  'Why does jealousy arise in love?',
];

export default function AskScreen() {
  const { themeMode } = useMobileStore();
  const c = themeMode === 'dark' ? mobileTheme.dark : mobileTheme.light;

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Ask me anything about Osho's vision — I answer from his recorded talks, always with cited sources.",
      sources: ['Sattva Grounded Companion'],
    },
  ]);

  const sendQuestion = async (qText?: string) => {
    const prompt = (qText ?? input).trim();
    if (!prompt || loading) return;
    if (!qText) setInput('');

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: prompt }]);
    setLoading(true);
    try {
      const reply = await mobileApi.askCompanion(prompt);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.answer,
          sources: reply.sources,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: c.bgBase }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={20}
      >
        <View style={styles.header}>
          <Text style={[styles.eyebrow, { color: c.accentLight }]}>● GROUNDED IN OSHO'S TALKS</Text>
          <Text style={[styles.title, { color: c.textPrimary }]}>Sattva Companion</Text>
        </View>

        <ScrollView contentContainerStyle={styles.chatScroll} showsVerticalScrollIndicator={false}>
          {messages.map((msg, idx) => (
            <FadeInCard
              key={msg.id}
              delay={idx === 0 ? 0 : 40}
              style={{
                backgroundColor: msg.role === 'user' ? c.accentDeep : c.bgSurface,
                borderColor: c.borderSubtle,
              }}
            >
              <View style={styles.msgHead}>
                <Sparkles color={msg.role === 'user' ? '#FFFFFF' : c.accentLight} size={14} />
                <Text
                  style={{
                    color: msg.role === 'user' ? '#E6F2FF' : c.accentLight,
                    fontSize: 11,
                    fontWeight: '700',
                  }}
                >
                  {msg.role === 'user' ? 'YOU' : 'SATTVA COMPANION'}
                </Text>
              </View>
              <Text style={{ color: msg.role === 'user' ? '#FFFFFF' : c.textPrimary, fontSize: 15, lineHeight: 22 }}>
                {msg.text}
              </Text>
              {msg.sources && msg.sources.length > 0 && (
                <Text style={{ color: c.textMuted, fontSize: 11, marginTop: 4 }}>
                  Source: {msg.sources.join(' · ')}
                </Text>
              )}
            </FadeInCard>
          ))}

          {loading && (
            <View style={{ paddingVertical: 12 }}>
              <ActivityIndicator color={c.accentLight} />
            </View>
          )}
        </ScrollView>

        {/* Suggested Prompts + Input */}
        <View style={[styles.composerWrap, { borderColor: c.borderSubtle, backgroundColor: c.bgBase }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestRow}>
            {SUGGESTED.map((s) => (
              <Pressable
                key={s}
                onPress={() => sendQuestion(s)}
                style={[styles.suggestChip, { borderColor: c.borderSubtle, backgroundColor: c.bgSurface }]}
              >
                <Text style={{ color: c.textSecondary, fontSize: 11 }}>{s}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={[styles.inputRow, { backgroundColor: c.bgSurface, borderColor: c.borderSubtle }]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask about love, fear, meditation..."
              placeholderTextColor={c.textMuted}
              style={[styles.input, { color: c.textPrimary }]}
              onSubmitEditing={() => sendQuestion()}
            />
            <Pressable
              onPress={() => sendQuestion()}
              style={[styles.sendBtn, { backgroundColor: c.accentPrimary }]}
            >
              <Send color="#FFFFFF" size={16} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 8, gap: 2 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  title: { fontSize: 28, fontWeight: '700' },
  chatScroll: { paddingHorizontal: 18, paddingBottom: 16, gap: 12 },
  msgHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  composerWrap: { paddingHorizontal: 18, paddingBottom: 96, paddingTop: 8, gap: 8, borderTopWidth: 1 },
  suggestRow: { gap: 8 },
  suggestChip: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9999,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14, padding: 0 },
  sendBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
