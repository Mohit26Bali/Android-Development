import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { RefreshControl, ScrollView, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { Button } from "../components/common/Button";
import { Chip } from "../components/common/Chip";
import { Field } from "../components/common/Field";
import { Footer } from "../components/common/Footer";
import { EmptyState, ErrorState, OfflineBanner, SkeletonRows } from "../components/common/States";
import { CategoryStrip } from "../components/item/CategoryStrip";
import { ItemTile } from "../components/item/ItemTile";
import { MyMatches } from "../components/item/MyMatches";
import { PEG_STEP, Pegboard } from "../components/shape/Pegboard";
import { useBoard, useCategories } from "../hooks/queries";
import { useKeyboardOpen } from "../hooks/useKeyboardOpen";
import { useLater } from "../hooks/useLater";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import type { CategoryCode } from "../models/item";
import { messageOf } from "../services/ApiError";
import type { BoardFilter } from "../services/items";
import { space } from "../theme/tokens";
import { createStyles, useColors } from "../theme/useTheme";

const views = {
  Open: { status: "OPEN" },
  Lost: { status: "OPEN", type: "LOST" },
  Found: { status: "OPEN", type: "FOUND" },
  Returned: { status: "RETURNED" },
} satisfies Record<string, BoardFilter>;
type ViewName = keyof typeof views;

/** Everything that hangs on the board. The holes move along with it. */
export function BoardScreen() {
  const s = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const { fontScale, width } = useWindowDimensions();
  const typing = useKeyboardOpen();
  const [view, setView] = useState<ViewName>("Open");
  const [category, setCategory] = useState<CategoryCode>();
  const [text, setText] = useState("");
  const search = useLater(text.trim());
  const categories = useCategories();
  const board = useBoard({ ...views[view], category, search: search || undefined });
  const pull = usePullToRefresh(() => Promise.all([board.refetch(), categories.refetch()]));
  const columns = fontScale > 1.4 || width < 320 ? 1 : 2;
  const filtered = view !== "Open" || category !== undefined || search !== "";

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const holes = useAnimatedStyle(() => ({ transform: [{ translateY: -(((y.value % PEG_STEP) + PEG_STEP) % PEG_STEP) }] }));

  return (
    <View style={{ flex: 1 }}>
      <View style={s.filters}>
        <Field bare label="Search" value={text} onChangeText={setText} placeholder="Search things and places" returnKeyType="search" autoCorrect={false} maxLength={60} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={s.strip} contentContainerStyle={s.chips} accessibilityRole="radiogroup">
          {(Object.keys(views) as ViewName[]).map((name) => <Chip key={name} label={name} selected={view === name} onPress={() => setView(name)} />)}
        </ScrollView>
      </View>
      <View style={{ flex: 1, overflow: "hidden" }}>
        <Animated.View style={[s.holes, holes]}><Pegboard /></Animated.View>
        <Animated.FlatList
          key={columns}
          data={board.data ?? []}
          numColumns={columns}
          keyExtractor={(i) => String(i.id)}
          renderItem={({ item }) => <View style={{ flex: 1 / columns }}><ItemTile item={item} /></View>}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={s.content}
          columnWrapperStyle={columns > 1 ? s.columns : undefined}
          refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} colors={[colors.action]} tintColor={colors.action} />}
          ListHeaderComponent={
            <View style={s.header}>
              {board.error && board.data ? <OfflineBanner /> : null}
              <MyMatches max={1} />
              {categories.data ? <CategoryStrip categories={categories.data} value={category} onChange={setCategory} /> : null}
            </View>
          }
          ListEmptyComponent={
            board.data ? (
              <EmptyState icon="magnify" title="Nothing here" text={filtered ? "Nothing on the board fits this. If you lost it, report it, and you see it here as soon as it is found." : "Nobody is missing anything."} />
            ) : board.error ? (
              <ErrorState message={messageOf(board.error)} onRetry={() => void board.refetch()} />
            ) : (
              <SkeletonRows />
            )
          }
        />
      </View>
      {typing ? null : <Footer inset={false}><Button icon="plus" label="Report something" onPress={() => navigation.navigate("Report")} /></Footer>}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  filters: { paddingHorizontal: space.screen, paddingBottom: space.m, gap: space.s, borderBottomWidth: 1, borderBottomColor: c.border },
  strip: { marginHorizontal: -space.screen, flexGrow: 0 },
  chips: { paddingHorizontal: space.screen, gap: space.s },
  holes: { position: "absolute", left: 0, right: 0, top: 0, bottom: -PEG_STEP },
  content: { padding: space.screen, paddingTop: space.m, gap: space.l },
  columns: { gap: space.m },
  header: { gap: space.m },
}));
