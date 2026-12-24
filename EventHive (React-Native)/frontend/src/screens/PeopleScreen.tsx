import { SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Loading } from "../components/common/Loading";
import { EmptyState, OfflineBanner } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { PersonRow } from "../components/hosting/PersonRow";
import { usePeople } from "../hooks/queries";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";
import { when } from "../utils/date";

/** For the organiser: who has a seat, and who waits for one. */
export function PeopleScreen({ route }: ScreenProps<"People">) {
  const { event } = route.params;
  const insets = useSafeAreaInsets();
  const query = usePeople(event.id);
  if (!query.data) return <Loading query={query} />;
  const seated = query.data.filter((p) => p.status === "ACTIVE");
  const waiting = query.data.filter((p) => p.status === "WAITING");
  const sections = [
    { title: `${seated.length} of ${event.capacity} seats`, data: seated },
    { title: `${waiting.length} waiting`, data: waiting },
  ].filter((s) => s.data.length > 0);
  return (
    <SectionList
      sections={sections}
      keyExtractor={(p) => String(p.id)}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{ padding: space.screen, paddingTop: space.s, paddingBottom: space.xl + insets.bottom }}
      ListHeaderComponent={
        <View style={{ gap: space.s }}>
          {query.error ? <OfflineBanner /> : null}
          <Txt variant="number">{event.title}</Txt>
          <Txt tone="muted">{when(event)}</Txt>
        </View>
      }
      renderSectionHeader={({ section }) => <Txt variant="heading" accessibilityRole="header" style={{ paddingTop: space.xl, paddingBottom: space.s }}>{section.title}</Txt>}
      renderItem={({ item, index }) => <PersonRow person={item} place={index + 1} />}
      ListEmptyComponent={<EmptyState icon="account-group-outline" title="Nobody yet" text="People appear here as soon as they register." />}
    />
  );
}
