/**
 * ReviewSheet.tsx: the sheet for writing or editing a review: stars, a comment, Save, and Delete when editing.
 *
 * Layer:   component (the form's text lives here; saving is the caller's)
 * Uses:    BottomSheet, StarInput, TextField, Button, TextLink, StatusBanner, theme
 * Used by: ReviewsSection
 * Why:     stars are required, the comment is optional (500 characters at most, as the server says). The sheet starts from the
 *          member's existing review when there is one, so editing is just changing it.
 */
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { TextField } from "@/components/common/TextField";
import { TextLink } from "@/components/common/TextLink";
import { Review } from "@/models/review";
import { colors, space, type } from "@/theme";
import { StarInput } from "./StarInput";

interface Props {
  visible: boolean;
  existing: Review | null;
  facilityName: string;
  saving: boolean;
  error: string | null;
  onSave: (rating: number, comment: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function ReviewSheet({ visible, existing, facilityName, saving, error, onSave, onDelete, onClose }: Props) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  useEffect(() => {
    if (visible) {
      setRating(existing?.rating ?? 0);
      setComment(existing?.comment ?? "");
    }
  }, [visible, existing]);

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.box}>
        <Text style={styles.title}>{existing ? "Edit your review" : "Write a review"}</Text>
        <Text style={styles.sub}>{facilityName}</Text>
        <StarInput value={rating} onChange={setRating} />
        <TextField label="Comment (optional)" value={comment} onChangeText={setComment} multiline maxLength={500} />
        {error ? <StatusBanner tone="danger" message={error} /> : null}
        <Button label="Save review" onPress={() => onSave(rating, comment)} loading={saving} disabled={rating === 0} />
        {existing ? <TextLink label="Delete my review" onPress={onDelete} disabled={saving} /> : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  box: { padding: space[4], paddingBottom: space[5], gap: space[3] },
  title: { ...type.heading, color: colors.text },
  sub: { ...type.body, color: colors.textMuted },
});
