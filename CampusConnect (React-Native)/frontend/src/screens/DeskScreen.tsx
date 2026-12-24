import { useNavigation } from "@react-navigation/native";

import { Loading } from "../components/common/Loading";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { EmptyState, OfflineBanner } from "../components/common/States";
import { ItemRow } from "../components/item/ItemRow";
import { useDesk } from "../hooks/queries";
import type { Claim } from "../models/claim";
import { daysAgo } from "../utils/date";
import { whereAndWhen } from "../utils/words";

/** Several people can claim the same thing. The desk compares them side by side, so it is one line. */
function byItem(claims: Claim[]) {
  const groups = new Map<number, Claim[]>();
  for (const c of claims) groups.set(c.item.id, [...(groups.get(c.item.id) ?? []), c]);
  return [...groups.values()];
}

export function DeskScreen() {
  const navigation = useNavigation();
  const desk = useDesk();
  if (!desk.data) return <Loading query={desk} />;
  const { toReview, toHandOver, notReceived, waitingLong } = desk.data;
  const nothing = toReview.length + toHandOver.length + notReceived.length + waitingLong.length === 0;
  return (
    <Screen bottomInset={false} onRefresh={desk.refetch}>
      {desk.error ? <OfflineBanner /> : null}
      {nothing ? <EmptyState icon="check" title="All done" text="New claims appear here by themselves." /> : null}
      {toReview.length > 0 ? (
        <Section title="Claims to decide">
          {byItem(toReview).map((claims) => (
            <ItemRow key={claims[0]!.item.id} item={claims[0]!.item} detail={claims.length === 1 ? `${claims[0]!.claimantName} claims it` : `${claims.length} people claim it`} onPress={() => navigation.navigate("Review", { itemId: claims[0]!.item.id })} />
          ))}
        </Section>
      ) : null}
      {toHandOver.length > 0 ? (
        <Section title="Waiting to be picked up">
          {toHandOver.map((c) => (
            <ItemRow key={c.id} item={c.item} detail={`For ${c.claimantName}${c.item.details?.receivedAt ? "" : ". Not handed in yet"}`} onPress={() => navigation.navigate("HandOver", { claimId: c.id, item: c.item, claimantName: c.claimantName })} />
          ))}
        </Section>
      ) : null}
      {notReceived.length > 0 ? (
        <Section title="Not handed in yet">
          {notReceived.map((i) => <ItemRow key={i.id} item={i} detail={`Found at ${whereAndWhen(i)}`} onPress={() => navigation.navigate("ItemDetails", { id: i.id })} />)}
        </Section>
      ) : null}
      {waitingLong.length > 0 ? (
        <Section title="Here for over 30 days">
          {waitingLong.map((i) => <ItemRow key={i.id} item={i} detail={`Found ${daysAgo(i.eventDate)} days ago. Nobody came for it.`} onPress={() => navigation.navigate("ItemDetails", { id: i.id })} />)}
        </Section>
      ) : null}
    </Screen>
  );
}
