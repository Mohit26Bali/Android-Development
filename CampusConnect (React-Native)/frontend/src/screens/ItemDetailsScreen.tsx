import { View } from "react-native";

import { Button } from "../components/common/Button";
import { Fact } from "../components/common/Fact";
import { Footer } from "../components/common/Footer";
import { Loading } from "../components/common/Loading";
import { Screen } from "../components/common/Screen";
import { OfflineBanner } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { ItemActions } from "../components/item/ItemActions";
import { Matches } from "../components/item/Matches";
import { PrivateFacts } from "../components/item/PrivateFacts";
import { Panel } from "../components/shape/Panel";
import { Shape, stateOf } from "../components/shape/Shape";
import { useItem, useMyClaims, useMyPosts } from "../hooks/queries";
import type { ScreenProps } from "../navigation/types";
import { useRole, useSession } from "../state/sessionStore";
import { space } from "../theme/tokens";
import { dateInText } from "../utils/date";
import { lostOrFound } from "../utils/words";

export function ItemDetailsScreen({ navigation, route }: ScreenProps<"ItemDetails">) {
  const { id } = route.params;
  const guest = useSession((s) => !s.token);
  const role = useRole();
  const posts = useMyPosts().data;
  // A guest who opens their own post from the board still gets the private part
  const reference = route.params.reference ?? (guest ? (posts?.find((i) => i.id === id)?.details?.reference ?? undefined) : undefined);
  const claimed = useMyClaims().data?.some((c) => c.item.id === id) ?? false;
  const query = useItem(id, reference);
  if (!query.data) return <Loading query={query} />;

  const { item, matches, canClaim } = query.data;
  const own = item.details?.reference != null;
  const staff = role === "STAFF"; // may claim too, but that is not what the desk is here for
  const claim = canClaim && !claimed ? <Button kind={staff ? "secondary" : "primary"} label="This is mine" onPress={() => navigation.navigate("Claim", { item })} /> : null;
  const lost = item.reportType === "LOST";
  return (
    <View style={{ flex: 1 }}>
      <Screen onRefresh={query.refetch} bottomInset={!claim || staff}>
        {query.error ? <OfflineBanner /> : null}
        <Panel><Shape category={item.category} state={stateOf(item)} size={180} drop={item.status === "RETURNED"} /></Panel>
        <View style={{ gap: space.xs }}>
          <Txt variant="label" tone="muted">{lostOrFound(item)}</Txt>
          <Txt variant="number" accessibilityRole="header">{item.itemName}</Txt>
          {item.description ? <Txt>{item.description}</Txt> : null}
          {item.limited ? <Txt tone="muted">More is known about it, but only the desk sees that. It says too much about the owner.</Txt> : null}
          <Fact icon="map-marker-outline" text={item.location.name === item.location.building ? item.location.name : `${item.location.name}, ${item.location.building}`} />
          <Fact icon="calendar-blank-outline" text={`${lost ? "Lost" : "Found"} ${dateInText(item.eventDate)}`} />
        </View>
        {claimed ? <Txt variant="strong">You claimed this. See Mine for how it is going.</Txt> : null}
        <PrivateFacts item={item} />
        {lost || item.details ? <Matches matches={matches} yours={lost && own} title={lost ? (own ? "Could this be yours?" : "Found, and looks like it") : "Somebody is looking for this"} /> : null}
        <ItemActions data={query.data} reference={reference} />
        {staff ? claim : null}
      </Screen>
      {claim && !staff ? <Footer>{claim}</Footer> : null}
    </View>
  );
}
