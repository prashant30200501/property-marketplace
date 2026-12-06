import { Tabs } from "expo-router";
import { Platform, StyleSheet, View, type ColorValue } from "react-native";
import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../constants/theme";

function tabIcon(focused: boolean, color: ColorValue) {
  const base = (name: ComponentProps<typeof Ionicons>["name"]) => (
    <View
      style={[
        styles.iconBox,
        focused && { backgroundColor: theme.colors.primary[100] },
      ]}
    >
      <Ionicons name={name} size={24} color={focused ? theme.colors.primary[800] : color} />
    </View>
  );
  return base;
}

export default function CustomerTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary[800],
        tabBarInactiveTintColor: theme.colors.text.tertiary,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused, color }) =>
            tabIcon(focused, color)(focused ? "home" : "home-outline"),
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ focused, color }) =>
            tabIcon(focused, color)(focused ? "compass" : "compass-outline"),
        }}
      />

      <Tabs.Screen
        name="saved"
        options={{
          title: "Saved",
          tabBarIcon: ({ focused, color }) =>
            tabIcon(focused, color)(focused ? "heart" : "heart-outline"),
        }}
      />

      <Tabs.Screen
        name="enquiries"
        options={{
          title: "Enquiries",
          tabBarIcon: ({ focused, color }) =>
            tabIcon(focused, color)(focused ? "document-text" : "document-text-outline"),
        }}
      />

      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ focused, color }) =>
            tabIcon(focused, color)(focused ? "person" : "person-outline"),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: theme.colors.background.secondary,
    borderTopColor: theme.colors.border.light,
    borderTopWidth: 1,
    height: Platform.OS === "ios" ? 86 : 66,
    paddingTop: 7,
    paddingBottom: Platform.OS === "ios" ? 23 : 7,
    elevation: 8,
  },
  tabItem: {
    paddingVertical: 2,
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
  },
  iconBox: {
    width: 40,
    height: 28,
    borderRadius: theme.borderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
});
