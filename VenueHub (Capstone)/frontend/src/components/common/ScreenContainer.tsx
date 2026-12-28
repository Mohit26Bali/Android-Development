/**
 * ScreenContainer.tsx: the frame every full screen sits in.
 *
 * Layer:   component (layout only)
 * Uses:    theme, react-native-safe-area-context (keeps content clear of the status bar and gesture bar)
 * Used by: LoginScreen, HomeScreen, and later every screen
 * Why:     one frame gives every screen the same background, margins and safe areas, and lets a form scroll
 *          above the keyboard. Content is aligned to the TOP, never centred, so it cannot disappear when the
 *          keyboard opens (a problem found earlier on the FoodRescue app).
 */
import { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, KEYBOARD_BEHAVIOR, space } from "@/theme";

export function ScreenContainer({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={KEYBOARD_BEHAVIOR}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  // 16 margins on a phone (the design system's `space-4`), with room below for the last button.
  content: { padding: space[4], paddingBottom: space[6], gap: space[4] },
});
