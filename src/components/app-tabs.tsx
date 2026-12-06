import { Tabs } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../constants/theme";

export default function AppTabs() {
  return (
    <Tabs
      initialRouteName="index"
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
          tabBarIcon: ({ focused, color }) => (
            <View style={[styles.iconContainer, focused && { backgroundColor: theme.colors.primary[100] }]}>
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={24}
                color={focused ? theme.colors.primary[800] : color}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ focused, color }) => (
            <View style={[styles.iconContainer, focused && { backgroundColor: theme.colors.primary[100] }]}>
              <Ionicons
                name={focused ? "compass" : "compass-outline"}
                size={24}
                color={focused ? theme.colors.primary[800] : color}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="saved"
        options={{
          title: "Saved",
          tabBarIcon: ({ focused, color }) => (
            <View style={[styles.iconContainer, focused && { backgroundColor: theme.colors.primary[100] }]}>
              <Ionicons
                name={focused ? "heart" : "heart-outline"}
                size={24}
                color={focused ? theme.colors.primary[800] : color}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="my-enquiries"
        options={{
          title: "Enquiries",
          tabBarIcon: ({ focused, color }) => (
            <View style={[styles.iconContainer, focused && { backgroundColor: theme.colors.primary[100] }]}>
              <Ionicons
                name={focused ? "document-text" : "document-text-outline"}
                size={24}
                color={focused ? theme.colors.primary[800] : color}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="my-account"
        options={{
          title: "Account",
          tabBarIcon: ({ focused, color }) => (
            <View style={[styles.iconContainer, focused && { backgroundColor: theme.colors.primary[100] }]}>
              <Ionicons
                name={focused ? "person" : "person-outline"}
                size={24}
                color={focused ? theme.colors.primary[800] : color}
              />
            </View>
          ),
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

  iconContainer: {
    width: 40,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.borderRadius.lg,
  },
});
