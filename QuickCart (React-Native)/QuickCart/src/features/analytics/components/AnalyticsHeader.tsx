import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PRIMARY_DARK, PRIMARY_LIGHT } from "../utils/chartColors";

// The top bar of both analytics screens: a back button and the title.
// It looks like the header of the Orders screen.
export default function AnalyticsHeader({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityLabel="Back"
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Text style={styles.backText}>‹</Text>
      </Pressable>

      <Text style={styles.heading}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingTop: 48,
    paddingBottom: 14,
    backgroundColor: "#ffffff",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PRIMARY_LIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontSize: 28,
    lineHeight: 32,
    color: PRIMARY_DARK,
  },
  heading: {
    fontSize: 22,
    fontWeight: "bold",
    color: PRIMARY_DARK,
  },
});
