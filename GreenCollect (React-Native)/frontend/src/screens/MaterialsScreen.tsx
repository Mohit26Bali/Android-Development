import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { View } from "react-native";

import { Screen } from "../components/common/Screen";
import { ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { MaterialBand } from "../components/material/MaterialBand";
import { useCategories } from "../hooks/queries";
import { messageOf } from "../services/ApiError";
import { useRole } from "../state/sessionStore";

/** The whole screen is one bale: a layer for each material we accept. */
export function MaterialsScreen() {
  const navigation = useNavigation();
  const role = useRole();
  const { data, error, refetch } = useCategories();
  const [open, setOpen] = useState<number>();
  if (!data) return error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Screen><SkeletonRows count={6} /></Screen>;
  const mayBook = role === "RESIDENT" || role === "GUEST";
  return (
    <Screen onRefresh={refetch} bottomInset={false}>
      <View style={{ gap: 3 }}>
        {data.map((c) => (
          <MaterialBand
            key={c.id}
            category={c}
            open={open === c.id}
            onToggle={() => setOpen(open === c.id ? undefined : c.id)}
            onBook={mayBook ? () => navigation.navigate("Book", { categoryId: c.id }) : undefined}
          />
        ))}
      </View>
      <Txt tone="muted">Food waste, nappies and medicines are never collected here.</Txt>
    </Screen>
  );
}
