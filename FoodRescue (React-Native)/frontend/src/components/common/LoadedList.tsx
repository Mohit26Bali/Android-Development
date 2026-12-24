// The body of a list screen: loading view, error view, the list with pull-to-refresh, and the empty state.
// Used by My reservations, My donations and the operator's list, so they all behave the same.
import { ReactElement, ReactNode } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { spacing, theme, typography } from "../../theme";
import { FadeInView } from "./FadeInView";
import { ErrorView } from "../feedback/ErrorView";
import { InlineMessage } from "../feedback/InlineMessage";
import { SkeletonList } from "../feedback/SkeletonList";

interface LoadedListProps<T> {
  data: T[] | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void;
  onRetry: () => void;
  keyExtractor: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  empty: ReactElement; // shown when the list is empty (an <EmptyState />)
  summary?: string; // a line above the list, e.g. "3 reservations"
  header?: ReactNode; // shown above the summary (for example a filter switcher)
  loadingMessage?: string;
}

export function LoadedList<T>({ data, loading, refreshing, error, onRefresh, onRetry, keyExtractor, renderItem, empty, summary, header, loadingMessage }: LoadedListProps<T>) {
  if (loading) return <SkeletonList label={loadingMessage} />;
  if (error && !data) return <ErrorView message={error} onRetry={onRetry} />;

  return (
    <FlatList
      style={styles.screen}
      data={data ?? []}
      keyExtractor={keyExtractor}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />}
      ListHeaderComponent={
        <View style={styles.header}>
          {/* A failed pull-to-refresh keeps the old list and says so here */}
          {error ? <InlineMessage kind="error" message={`Could not refresh. ${error}`} /> : null}
          {header}
          {summary ? (
            <Text style={styles.summary} accessibilityLiveRegion="polite">
              {summary}
            </Text>
          ) : null}
        </View>
      }
      renderItem={({ item, index }) => <FadeInView index={index}>{renderItem(item, index)}</FadeInView>}
      ListEmptyComponent={empty}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: spacing.base, gap: spacing.md, flexGrow: 1 },
  header: { gap: spacing.sm, marginBottom: spacing.xs },
  summary: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
});
