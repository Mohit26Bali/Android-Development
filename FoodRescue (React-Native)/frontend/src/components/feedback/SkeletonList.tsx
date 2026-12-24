// Loading placeholders shaped like the real screens, instead of a spinner.
import { StyleSheet, View } from "react-native";

import { radius, spacing } from "../../theme";
import { Card } from "../common/Card";
import { SkeletonBlock, SkeletonGroup } from "./Skeleton";

function CardSkeleton() {
  return (
    <Card style={styles.card}>
      <SkeletonBlock height={144} radius={0} />
      <View style={styles.body}>
      <SkeletonBlock width="62%" height={20} />
      <SkeletonBlock width="34%" height={14} />
      <SkeletonBlock width="72%" height={16} />
      <SkeletonBlock width="56%" height={16} />
      <View style={styles.footer}>
        <SkeletonBlock width={88} height={26} radius={radius.pill} />
        <SkeletonBlock width="36%" height={14} />
      </View>
      </View>
    </Card>
  );
}

export function SkeletonList({ count = 4, label = "Loading" }: { count?: number; label?: string }) {
  return (
    <SkeletonGroup label={label}>
      <View style={styles.list}>
        {Array.from({ length: count }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </View>
    </SkeletonGroup>
  );
}

export function DetailsSkeleton() {
  return (
    <SkeletonGroup label="Loading donation">
      <SkeletonBlock height={240} radius={0} />
      <View style={styles.list}>
        <SkeletonBlock width="70%" height={28} />
        <SkeletonBlock width="40%" height={16} />
        <SkeletonBlock height={56} radius={radius.md} />
        <View style={styles.facts}>
          <SkeletonBlock width="31%" height={64} radius={radius.lg} />
          <SkeletonBlock width="31%" height={64} radius={radius.lg} />
          <SkeletonBlock width="31%" height={64} radius={radius.lg} />
        </View>
        <Card>
          <SkeletonBlock width="50%" height={18} />
          <SkeletonBlock width="40%" height={14} />
          <SkeletonBlock width="60%" height={16} />
          <SkeletonBlock width="35%" height={14} />
          <SkeletonBlock width="75%" height={16} />
        </Card>
        <Card>
          <SkeletonBlock width="30%" height={18} />
          <SkeletonBlock width="45%" height={14} />
          <SkeletonBlock width="80%" height={16} />
        </Card>
      </View>
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, gap: 0, overflow: "hidden" },
  body: { padding: spacing.base, gap: spacing.sm },
  list: { padding: spacing.base, gap: spacing.md },
  facts: { flexDirection: "row", justifyContent: "space-between" },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.xs },
});
