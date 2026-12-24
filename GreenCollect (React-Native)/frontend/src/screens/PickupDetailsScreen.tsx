import { View } from "react-native";

import { PickupScale } from "../components/bale/PickupScale";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { ErrorState, OfflineBanner, Skeleton } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { LiveCard } from "../components/live/LiveCard";
import { Actions } from "../components/pickup/Actions";
import { Facts } from "../components/pickup/Facts";
import { HistoryList } from "../components/pickup/HistoryList";
import { StatusSteps } from "../components/pickup/StatusSteps";
import { whenText } from "../components/pickup/status";
import { usePickup } from "../hooks/queries";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { space } from "../theme/tokens";

export function PickupDetailsScreen({ route: { params } }: ScreenProps<"PickupDetails">) {
  const { data, error, refetch } = usePickup(params.id, params.reference);
  if (!data) return error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Screen><Skeleton height={280} /><Skeleton height={120} /></Screen>;
  const p = data.request;
  return (
    <Screen onRefresh={refetch}>
      {error ? <OfflineBanner /> : null}
      <View style={{ gap: space.m }}>
        <Txt variant="number" accessibilityRole="header">{whenText(p)}</Txt>
        <StatusSteps status={p.status} />
        {p.missedCount > 0 && p.status === "SCHEDULED" ? <Txt tone="ageing">{p.missedCount === 1 ? "Moved once, because it could not be collected." : `Moved ${p.missedCount} times, because it could not be collected.`}</Txt> : null}
      </View>
      <LiveCard pickup={p} map />
      <PickupScale key={p.status} pickup={p} press={params.justWeighed} />
      <Actions key={`actions-${p.status}`} pickup={p} reference={params.reference} />
      <Section title="Details"><Facts pickup={p} /></Section>
      <Section title="What happened"><HistoryList history={data.history} /></Section>
    </Screen>
  );
}
