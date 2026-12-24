import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import type { Match } from "../../models/item";
import { space } from "../../theme/tokens";
import { whereAndWhen, why } from "../../utils/words";
import { Section } from "../common/Section";
import { ItemRow } from "./ItemRow";
import { MatchCard } from "./MatchCard";

/** Yellow only for the person who lost it. For everybody else it is a normal list. */
export function Matches({ matches, title, yours }: { matches: Match[]; title: string; yours: boolean }) {
  const navigation = useNavigation();
  if (matches.length === 0) return null;
  return (
    <Section title={title}>
      {yours ? (
        <View style={{ gap: space.s, paddingTop: space.s }}>{matches.map((m) => <MatchCard key={m.item.id} match={m} />)}</View>
      ) : (
        matches.map((m) => <ItemRow key={m.item.id} item={m.item} detail={`${whereAndWhen(m.item)}. ${why(m)}`} onPress={() => navigation.navigate("ItemDetails", { id: m.item.id })} />)
      )}
    </Section>
  );
}
