import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { ClaimRow } from "../components/claim/ClaimRow";
import { PickupCard } from "../components/claim/PickupCard";
import { Button } from "../components/common/Button";
import { Loading } from "../components/common/Loading";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { EmptyState, OfflineBanner } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { ItemRow } from "../components/item/ItemRow";
import { MyMatches } from "../components/item/MyMatches";
import { useMyClaims, useMyPosts } from "../hooks/queries";
import { useSession } from "../state/sessionStore";
import { space } from "../theme/tokens";

/** First what needs doing: codes to show, then matches, claims and posts. */
export function MineScreen() {
  const navigation = useNavigation();
  const guest = useSession((s) => !s.token);
  const claims = useMyClaims();
  const posts = useMyPosts();
  if (!claims.data) return <Loading query={claims} />;
  if (!posts.data) return <Loading query={posts} />;

  const ready = claims.data.filter((c) => c.pickupCode && !c.handedOverAt);
  const rest = claims.data.filter((c) => !ready.includes(c));
  const nothing = claims.data.length === 0 && posts.data.length === 0;
  return (
    <Screen bottomInset={false} onRefresh={() => Promise.all([claims.refetch(), posts.refetch()])}>
      {claims.error || posts.error ? <OfflineBanner /> : null}
      {ready.map((c) => <PickupCard key={c.id} claim={c} />)}
      <MyMatches />
      {nothing ? (
        <EmptyState icon="key-outline" title="Nothing of yours yet" text="What you report or claim appears here.">
          <Button label="Report something" onPress={() => navigation.navigate("Report")} />
        </EmptyState>
      ) : null}
      {rest.length > 0 ? (
        <Section title="Your claims">{rest.map((c) => <ClaimRow key={c.id} claim={c} onPress={() => navigation.navigate("ItemDetails", { id: c.item.id })} />)}</Section>
      ) : null}
      {posts.data.length > 0 ? (
        <Section title="Your posts">{posts.data.map((i) => <ItemRow key={i.id} item={i} onPress={() => navigation.navigate("ItemDetails", { id: i.id, reference: guest ? i.details!.reference! : undefined })} />)}</Section>
      ) : null}
      {guest ? (
        <View style={{ gap: space.s }}>
          <Txt tone="muted">You are a guest, so this list is only on this phone.</Txt>
          <Button kind="secondary" icon="tag-outline" label="Find with a reference" onPress={() => navigation.navigate("FindReference")} />
        </View>
      ) : null}
    </Screen>
  );
}
