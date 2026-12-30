import { Tabs } from 'expo-router';
import { Bookmark, BookOpen, Home, Layers, Sparkles } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useMobileStore } from '@/store/useMobileStore';
import { mobileTheme } from '@/theme';

export default function TabsLayout() {
  const themeMode = useMobileStore((s) => s.themeMode);
  const c = themeMode === 'dark' ? mobileTheme.azure : mobileTheme.amber;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accentLight,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: {
          position: 'absolute',
          bottom: 16,
          left: 16,
          right: 16,
          height: 64,
          borderRadius: 9999,
          backgroundColor: c.bgNavPill,
          borderTopWidth: 1,
          borderWidth: 1,
          borderColor: c.borderSubtle,
          paddingBottom: 6,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="archive"
        options={{
          title: 'Archive',
          tabBarIcon: ({ color, size }) => <Layers color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="ask"
        options={{
          title: '',
          tabBarIcon: () => (
            <View
              style={[
                styles.fab,
                { backgroundColor: c.accentPrimary, borderColor: c.bgBase },
              ]}
            >
              <Sparkles color="#FFFFFF" size={24} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="corpus"
        options={{
          title: 'Corpus',
          tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: 'Saved',
          tabBarIcon: ({ color, size }) => <Bookmark color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: mobileTheme.palette.azure500,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
    borderWidth: 3,
    borderColor: mobileTheme.dark.bgBase,
  },
});
