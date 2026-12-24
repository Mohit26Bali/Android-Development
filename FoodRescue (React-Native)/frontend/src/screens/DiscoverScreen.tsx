// Discover: the donations an organisation can reserve. The hero slides away as you scroll; search and categories stay pinned.
// Layout only: the loading, search and sorting are in useDiscover.
import { Animated, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { FadeInView } from "../components/common/FadeInView";
import { SearchBar } from "../components/common/SearchBar";
import { SegmentedControl } from "../components/common/SegmentedControl";
import { CategoryFilter } from "../components/donation/CategoryFilter";
import { DiscoverHero } from "../components/donation/DiscoverHero";
import { DonationCard } from "../components/donation/DonationCard";
import { EmptyState } from "../components/feedback/EmptyState";
import { ErrorView } from "../components/feedback/ErrorView";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { SkeletonList } from "../components/feedback/SkeletonList";
import { useCollapsingHeader } from "../hooks/useCollapsingHeader";
import { useDiscover } from "../hooks/useDiscover";
import { Donation } from "../models/donation";
import { OrganisationTabScreenProps } from "../navigation/types";
import { spacing, theme, typography } from "../theme";
import { CATEGORY_LABELS } from "../utils/categories";
import { describeResults, SORT_OPTIONS } from "../utils/discoverFilter";

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList<Donation>);

export function DiscoverScreen({ navigation }: OrganisationTabScreenProps<"Discover">) {
  const d = useDiscover();
  const header = useCollapsingHeader();
  const typed = d.query.trim().length > 0;
  const below = { paddingTop: header.headerHeight };

  let body;
  if (d.loading) {
    body = (
      <View style={[styles.fill, below]}>
        <SkeletonList label="Loading donations" />
      </View>
    );
  } else if (d.error && !d.data) {
    body = (
      <View style={[styles.fill, below]}>
        <ErrorView message={d.error} onRetry={d.retry} />
      </View>
    );
  } else {
    body = (
      <AnimatedFlatList
        data={d.visible}
        keyExtractor={(donation) => String(donation.id)}
        onScroll={header.onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.list, below]}
        refreshControl={
          <RefreshControl refreshing={d.refreshing} onRefresh={d.refresh} colors={[theme.colors.primary]} progressViewOffset={header.headerHeight} />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {d.error ? <InlineMessage kind="error" message={`Could not refresh. ${d.error}`} /> : null}
            <SegmentedControl label="Sort donations" options={SORT_OPTIONS} value={d.sort} onChange={d.setSort} />
            <Text style={styles.count} accessibilityLiveRegion="polite">
              {describeResults(d.visible.length, d.category ? CATEGORY_LABELS[d.category] : null, d.query)}
            </Text>
          </View>
        }
        renderItem={({ item, index }: { item: Donation; index: number }) => (
          <FadeInView index={index}>
            <DonationCard donation={item} onPress={() => navigation.navigate("DonationDetails", { donationId: item.id })} />
          </FadeInView>
        )}
        ListEmptyComponent={
          typed ? (
            <EmptyState
              icon="discover"
              title="No matches"
              message={`Nothing matches “${d.query.trim()}”. Try a different word.`}
              actionTitle="Clear search"
              onAction={() => d.setQuery("")}
            />
          ) : (
            <EmptyState
              icon="discover"
              title="No donations right now"
              message={d.category ? `There are no ${CATEGORY_LABELS[d.category].toLowerCase()} donations at the moment.` : "New donations will show up here. Pull down to refresh."}
              actionTitle={d.category ? "Show all categories" : undefined}
              onAction={d.category ? () => d.setCategory(null) : undefined}
            />
          )
        }
      />
    );
  }

  return (
    <View style={styles.screen}>
      {body}
      <Animated.View style={[styles.header, { transform: [{ translateY: header.translateY }] }]} onLayout={header.onHeaderLayout}>
        <DiscoverHero summary={d.summary} opacity={header.heroOpacity} onLayout={header.onHeroLayout} />
        <SearchBar value={d.query} onChangeText={d.setQuery} />
        <CategoryFilter selected={d.category} onSelect={d.setCategory} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  fill: { flex: 1 },
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 2, elevation: 2, gap: spacing.sm, paddingBottom: spacing.xs, backgroundColor: theme.colors.background },
  list: { paddingHorizontal: spacing.base, paddingBottom: spacing.xl, gap: spacing.md, flexGrow: 1 },
  listHeader: { gap: spacing.sm, marginBottom: spacing.xs },
  count: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
});
