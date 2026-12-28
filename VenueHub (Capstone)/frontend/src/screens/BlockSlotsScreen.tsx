/**
 * BlockSlotsScreen.tsx: the administrator's Block slots tab: close a facility for a period (layout only).
 *
 * Layer:   screen
 * Uses:    hooks (useBlocks, useBlockForm), components (ChoiceChips, BlockFormCard, BlockCard, EmptyState,
 *          RowSkeleton, StatusBanner, ScreenFrame)
 * Used by: app/(app)/(tabs)/blocks.tsx, the route "/blocks"
 * Why:     maintenance or a private event means a facility cannot be booked for a while. The administrator chooses the
 *          facility, fills in the form, and the blocks below show what is already closed, each removable. Blocking
 *          never cancels anyone's booking: if one falls inside the period the server refuses and says so.
 */
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { BlockCard } from "@/components/admin/BlockCard";
import { BlockFormCard } from "@/components/admin/BlockFormCard";
import { ChoiceChips } from "@/components/common/ChoiceChips";
import { EmptyState } from "@/components/common/EmptyState";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { StatusBanner } from "@/components/common/StatusBanner";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useBlockForm } from "@/hooks/useBlockForm";
import { useBlocks } from "@/hooks/useBlocks";
import { colors, space, type } from "@/theme";

export function BlockSlotsScreen() {
  const data = useBlocks();
  const form = useBlockForm(data.facilityId, () => void data.reloadBlocks());

  if (data.facilitiesLoading) return <ScreenFrame><View style={styles.content}><RowSkeleton /></View></ScreenFrame>;
  if (data.facilitiesError || data.facilities.length === 0) {
    return (
      <ScreenFrame>
        <EmptyState illustration="admin-blocks" title="No facilities to block" message={data.facilitiesError ?? "Add a facility first."} actionLabel="Try again" onAction={data.reloadFacilities} />
      </ScreenFrame>
    );
  }

  return (
    <ScreenFrame>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void data.reloadBlocks()} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        <Text style={styles.title}>Block slots</Text>
        <ChoiceChips options={data.facilities.map((f) => ({ key: f.id, label: f.name }))} selected={data.facilityId} onSelect={data.chooseFacility} />
        <BlockFormCard
          minDate={form.minDate}
          maxDate={form.maxDate}
          date={form.date}
          onDate={form.setDate}
          startHour={form.startHour}
          onStartHour={form.setStartHour}
          endHour={form.endHour}
          onEndHour={form.setEndHour}
          reason={form.reason}
          onReason={form.setReason}
          reasonError={form.reasonError}
          formError={form.formError}
          submitting={form.submitting}
          onSubmit={() => void form.submit()}
        />
        <Text style={styles.section}>Blocked periods</Text>
        {data.removeError ? <StatusBanner tone="danger" message={data.removeError} actionLabel="Dismiss" onAction={data.clearRemoveError} /> : null}
        {data.blocksLoading ? <RowSkeleton /> : null}
        {data.blocksError ? <StatusBanner tone="danger" message={data.blocksError} actionLabel="Try again" onAction={data.reloadBlocks} /> : null}
        {!data.blocksLoading && !data.blocksError && data.blocks.length === 0 ? <Text style={styles.none}>Nothing is blocked for this facility.</Text> : null}
        {data.blocks.map((block) => (
          <BlockCard key={block.id} block={block} busy={data.removingId === block.id} onRemove={() => void data.remove(block.id)} />
        ))}
      </ScrollView>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6], gap: space[4] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  section: { ...type.overline, color: colors.textMuted, textTransform: "uppercase" },
  none: { ...type.body, color: colors.textMuted },
});
