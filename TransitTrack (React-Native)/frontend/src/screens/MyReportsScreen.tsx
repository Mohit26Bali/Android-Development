import { FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState, ErrorState, SkeletonRows } from "../components/common/States";
import { ReportRow } from "../components/report/ReportRow";
import { useMyReports } from "../hooks/queries";
import { useNow } from "../hooks/useNow";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { space } from "../theme/tokens";

export function MyReportsScreen({ navigation }: ScreenProps<"MyReports">) {
  const now = useNow(30_000);
  const insets = useSafeAreaInsets();
  const { data, error, refetch } = useMyReports();
  const pull = usePullToRefresh(refetch);
  return (
    <FlatList
      data={data ?? []}
      keyExtractor={(r) => String(r.id)}
      renderItem={({ item }) => <ReportRow report={item} now={now} onPress={() => navigation.navigate("ReportDetails", { reportId: item.id })} />}
      contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: insets.bottom + space.xl }}
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} />}
      ListEmptyComponent={
        data ? (
          <EmptyState icon="clipboard-text-outline" title="No reports yet" text="Reports you send while signed in appear here, with what the operator did about them." />
        ) : error ? (
          <ErrorState message={messageOf(error)} onRetry={() => void refetch()} />
        ) : (
          <SkeletonRows />
        )
      }
    />
  );
}
