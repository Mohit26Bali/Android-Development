import { ScrollView, View } from "react-native";

import type { EventFilter } from "../../services/events";
import { space } from "../../theme/tokens";
import { CATEGORIES, CATEGORY_CODES } from "../../utils/words";
import { Chip } from "../common/Chip";
import { Field } from "../common/Field";

export function Filters({ filter, onChange }: { filter: EventFilter; onChange: (filter: EventFilter) => void }) {
  return (
    <View style={{ gap: space.m }}>
      <Field bare label="Search events" placeholder="Search by title, place or text" value={filter.search} onChangeText={(search) => onChange({ ...filter, search })} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
      {/* Runs to the edges of the screen, so it is clear that there is more */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -space.screen }} contentContainerStyle={{ gap: space.s, paddingHorizontal: space.screen }} accessibilityRole="radiogroup">
        <Chip label="All" selected={filter.category === null} onPress={() => onChange({ ...filter, category: null })} />
        {CATEGORY_CODES.map((code) => (
          <Chip key={code} label={CATEGORIES[code].label} selected={filter.category === code} onPress={() => onChange({ ...filter, category: code })} />
        ))}
      </ScrollView>
    </View>
  );
}
