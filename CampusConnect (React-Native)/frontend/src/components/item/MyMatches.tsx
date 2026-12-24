import { View } from "react-native";

import { useMyMatches } from "../../hooks/queries";
import { space } from "../../theme/tokens";
import { MatchCard } from "./MatchCard";

/** Found things that could belong to this person. Nothing at all when there are none. */
export function MyMatches({ max = 3 }: { max?: number }) {
  const matches = useMyMatches().slice(0, max);
  if (matches.length === 0) return null;
  return (
    <View style={{ gap: space.s }}>
      {matches.map(({ lost, match }, n) => <MatchCard key={`${lost.id}-${match.item.id}`} match={match} title={n === 0 ? "Could this be yours?" : undefined} />)}
    </View>
  );
}
