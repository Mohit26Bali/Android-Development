// Screen frame for forms: stays clear of the notch, scrolls when the keyboard is open,
// and keeps taps working on buttons while the keyboard is showing.
import { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { spacing, theme } from "../../theme";

// inTab: a long form inside a tab. The header and tab bar already keep it clear of the edges, and it must start at the top
// (centring a tall form made it scroll out of sight when the keyboard opened).
export function FormScreen({ children, inTab = false }: { children: ReactNode; inTab?: boolean }) {
  return (
    <SafeAreaView style={styles.safe} edges={inTab ? [] : undefined}>
      {/* On Android the window already resizes for the keyboard; iOS needs the padding */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={[styles.content, inTab && styles.top]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  flex: { flex: 1 },
  top: { justifyContent: "flex-start" },
  content: { flexGrow: 1, padding: spacing.xl, gap: spacing.base, justifyContent: "center" },
});
