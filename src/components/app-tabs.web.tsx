import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, View, StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { theme } from '@/constants/theme';

import type { Href } from 'expo-router';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href={"/" as Href} asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="explore" href={"/explore" as Href} asChild>
            <TabButton>Explore</TabButton>
          </TabTrigger>
          <TabTrigger name="saved" href={"/saved" as Href} asChild>
            <TabButton>Saved</TabButton>
          </TabTrigger>
          <TabTrigger name="my-enquiries" href={"/my-enquiries" as Href} asChild>
            <TabButton>Enquiries</TabButton>
          </TabTrigger>
          <TabTrigger name="my-account" href={"/my-account" as Href} asChild>
            <TabButton>Account</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ...props }: TabTriggerSlotProps) {
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        styles.tabButtonView,
        isFocused && { backgroundColor: theme.colors.primary[100] },
        pressed && styles.pressed,
      ]}
    >
      <ThemedText
        type="small"
        style={
          isFocused ? { color: theme.colors.primary[800], fontWeight: '700' } : undefined
        }>
        {children}
      </ThemedText>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View {...props} style={styles.tabListContainer}>
      <View style={styles.innerContainer}>
        <ThemedText type="default" style={styles.brandText}>
          Nestora
        </ThemedText>
        {props.children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: theme.borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: 8,
    maxWidth: 1200,
    backgroundColor: theme.colors.background.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    ...theme.shadows.md,
  },
  brandText: {
    marginRight: 'auto',
    color: theme.colors.primary[800],
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.extrabold,
    letterSpacing: 0.5,
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: theme.borderRadius.lg,
  },
});
