import { ReactNode, useMemo } from "react";

import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { PRIMARY, TEXT, TEXT_MUTED } from "../utils/chartColors";
import { Text } from "../../../components/themed";
import { useTheme, type Theme } from "../../../theme";

// The white card every chart sits in. It draws the title and takes care of the
// four things any chart can be doing, so the chart components only draw charts:
//   - loading the first time      -> a spinner
//   - an error                    -> the message and a "Try Again" button
//   - no data to show             -> a friendly message
//   - data                        -> the chart (the children)
type Props = {
  title: string;
  subtitle?: string;
  // Something shown under the title, e.g. the Daily / Weekly / Monthly buttons
  controls?: ReactNode;
  loading: boolean;
  error: string | null;
  // true when there is nothing to draw (no data yet, or all zeros)
  empty: boolean;
  emptyMessage?: string;
  onRetry: () => void;
  // The chart itself
  children: ReactNode;
};

export default function ChartCard({
  title,
  subtitle,
  controls,
  loading,
  error,
  empty,
  emptyMessage = "No orders to show yet.",
  onRetry,
  children,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  let body: ReactNode;

  if (error) {
    body = (
      <View style={styles.state}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={onRetry}>
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
  } else if (loading && empty) {
    body = (
      <View style={styles.state}>
        <ActivityIndicator size="large" color={PRIMARY} />
      </View>
    );
  } else if (empty) {
    body = (
      <View style={styles.state}>
        <Text style={styles.message}>{emptyMessage}</Text>
      </View>
    );
  } else {
    body = children;
  }

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>

        {/* Small spinner while a chart that already has data is reloading */}
        {loading && !empty ? (
          <ActivityIndicator size="small" color={PRIMARY} />
        ) : null}
      </View>

      {controls ? <View style={styles.controls}>{controls}</View> : null}

      {body}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: t.surface,
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
      elevation: 2,
      shadowColor: "#000000",
      shadowOpacity: 0.08,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    titleText: {
      flex: 1,
    },
    title: {
      fontSize: 17,
      fontWeight: "700",
      color: TEXT,
    },
    subtitle: {
      marginTop: 2,
      fontSize: 13,
      color: TEXT_MUTED,
    },
    controls: {
      marginTop: 12,
    },
    // Same height whatever is inside, so the card does not jump around
    state: {
      minHeight: 180,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 16,
    },
    message: {
      fontSize: 14,
      color: TEXT_MUTED,
      textAlign: "center",
    },
    error: {
      fontSize: 14,
      color: t.danger,
      textAlign: "center",
      marginBottom: 12,
    },
    retryButton: {
      backgroundColor: PRIMARY,
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 8,
    },
    retryText: {
      color: "#ffffff",
      fontWeight: "600",
    },
  });
