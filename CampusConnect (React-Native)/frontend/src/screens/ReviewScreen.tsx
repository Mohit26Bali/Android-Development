import { View } from "react-native";

import { ClaimReview } from "../components/claim/ClaimReview";
import { Fact } from "../components/common/Fact";
import { Loading } from "../components/common/Loading";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { OfflineBanner } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { DeskPhoto } from "../components/item/DeskPhoto";
import { Shape, stateOf } from "../components/shape/Shape";
import { useCategories, useClaimsOf, useItem } from "../hooks/queries";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";
import { whereAndWhen } from "../utils/words";

/** What the finder told us, and under it what each claimant says. */
export function ReviewScreen({ route }: ScreenProps<"Review">) {
  const item = useItem(route.params.itemId);
  const claims = useClaimsOf(route.params.itemId);
  const categories = useCategories().data;
  if (!item.data) return <Loading query={item} />;
  if (!claims.data) return <Loading query={claims} />;
  const i = item.data.item;
  const secret = categories?.find((c) => c.code === i.category)?.sensitive ?? false;
  const open = claims.data.filter((c) => c.status === "SUBMITTED").length;
  return (
    <Screen onRefresh={() => Promise.all([item.refetch(), claims.refetch()])}>
      {item.error || claims.error ? <OfflineBanner /> : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.l }}>
        <Shape category={i.category} state={stateOf(i)} size={72} />
        <View style={{ flex: 1 }}>
          <Txt variant="title" accessibilityRole="header">{i.itemName}</Txt>
          <Txt variant="small" tone="muted">{whereAndWhen(i)}</Txt>
        </View>
      </View>
      <Section title="What the finder told us">
        <Fact icon="lock-outline" text={i.details?.privateDetail ?? "No private detail. Ask more when they come to the desk."} />
        {i.question ? <Fact icon="help-circle-outline" text={i.question} /> : null}
        {i.description ? <Fact icon="text" text={`${secret ? "Not on the board" : "On the board, for everybody"}: ${i.description}`} /> : null}
        {i.details?.hasPhoto ? <DeskPhoto id={i.id} /> : null}
      </Section>
      <Section title={claims.data.length === 0 ? "Nobody has claimed it" : "What they say"}>
        <View style={{ gap: space.m, paddingTop: space.s }}>{claims.data.map((c) => <ClaimReview key={c.id} claim={c} others={open - 1} />)}</View>
      </Section>
    </Screen>
  );
}
