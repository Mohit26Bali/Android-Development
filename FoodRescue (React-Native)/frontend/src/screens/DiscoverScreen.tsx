// Discover: the donations an organisation can reserve. Layout only; the loading is in useDiscover.
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { CategoryFilter } from "../components/donation/CategoryFilter";
import { DonationCard } from "../components/donation/DonationCard";
import { EmptyState } from "../components/feedback/EmptyState";
import { ErrorView } from "../components/feedback/ErrorView";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { LoadingView } from "../components/feedback/LoadingView";
import { useDiscover } from "../hooks/useDiscover";
import { OrganisationTabScreenProps } from "../navigation/types";
import { spacing, theme, typography } from "../theme";
import { CATEGORY_LABELS } from "../utils/categories";

export function DiscoverScreen({ navigation }: OrganisationTabScreenProps<"Discover">) {
  const { category, setCategory, data, loading, refreshing, error, refresh, retry } = useDiscover();

  return (
    <View style={styles.screen}>
      <CategoryFilter selected={category} onSelect={setCategory} />

      {loading ? (
        <LoadingView message="Loading donations..." />
      ) : error && !data ? (
        <ErrorView message={error} onRetry={retry} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(donation) => String(donation.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[theme.colors.primary]} />}
          ListHeaderComponent={
            <View style={styles.header}>
              {/* A failed pull-to-refresh keeps the old list and says so here */}
              {error ? <InlineMessage kind="error" message={`Could not refresh. ${error}`} /> : null}
              <Text style={styles.count} accessibilityLiveRegion="polite">
                {data?.length ?? 0} available{category ? ` in ${CATEGORY_LABELS[category]}` : ""}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <DonationCard donation={item} onPress={() => navigation.navigate("DonationDetails", { donationId: item.id })} />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="discover"
              title="No donations right now"
              message={category ? `There are no ${CATEGORY_LABELS[category].toLowerCase()} donations at the moment.` : "New donations will show up here. Pull down to refresh."}
              actionTitle={category ? "Show all categories" : undefined}
              onAction={category ? () => setCategory(null) : undefined}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: spacing.base, paddingTop: spacing.xs, gap: spacing.md, flexGrow: 1 },
  header: { gap: spacing.sm, marginBottom: spacing.xs },
  count: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
});
