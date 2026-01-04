import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import PartnersScreen from "@/screens/PartnersScreen";
import FamilyTreeScreen from "@/screens/FamilyTreeScreen";
import DiscordScreen from "@/screens/DiscordScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Main: undefined;
  Partners: undefined;
  FamilyTree: undefined;
  Discord: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Main"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Partners"
        component={PartnersScreen}
        options={{
          presentation: "modal",
          headerTitle: "Partners",
        }}
      />
      <Stack.Screen
        name="FamilyTree"
        component={FamilyTreeScreen}
        options={{
          presentation: "modal",
          headerTitle: "Family Tree",
        }}
      />
      <Stack.Screen
        name="Discord"
        component={DiscordScreen}
        options={{
          presentation: "modal",
          headerTitle: "Discord",
        }}
      />
    </Stack.Navigator>
  );
}
