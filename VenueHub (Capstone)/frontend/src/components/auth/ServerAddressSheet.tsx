/**
 * ServerAddressSheet.tsx: a panel for typing the address of the VenueHub backend.
 *
 * Layer:   component (layout; the checking and saving are done by the hook that the screen passes in)
 * Uses:    BottomSheet, TextField, Button, TextLink, StatusBanner, theme
 * Used by: screens/LoginScreen
 * Why:     the backend usually runs on a laptop whose Wi-Fi address changes. The app now finds it by itself in most cases, but
 *          when it cannot, this panel is the way out: type the laptop's address once, it is tested, saved and used from then on.
 */
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { TextField } from "@/components/common/TextField";
import { TextLink } from "@/components/common/TextLink";
import { colors, space, type } from "@/theme";

interface ServerAddressSheetProps {
  visible: boolean;
  onClose: () => void;
  current: string;
  automatic: boolean;
  busy: boolean;
  error: string;
  onSave: (text: string) => Promise<boolean>;
  onAutomatic: () => void;
}

export function ServerAddressSheet({ visible, onClose, current, automatic, busy, error, onSave, onAutomatic }: ServerAddressSheetProps) {
  const [text, setText] = useState("");

  async function save() {
    if (await onSave(text)) onClose();
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.body}>
        <Text style={styles.title}>Server address</Text>
        <Text style={styles.hint}>Using {current} ({automatic ? "found automatically" : "saved by you"}). Type the address of the computer that runs the VenueHub backend, for example 192.168.1.20.</Text>
        <TextField label="Address" value={text} onChangeText={setText} keyboardType="url" autoCapitalize="none" autoComplete="off" returnKeyType="done" onSubmitEditing={save} />
        {error ? <StatusBanner tone="danger" message={error} /> : null}
        <Button label="Test and save" onPress={save} loading={busy} />
        {automatic ? null : <TextLink label="Use automatic instead" onPress={onAutomatic} disabled={busy} />}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { padding: space[4], gap: space[3] },
  title: { ...type.title, color: colors.text },
  hint: { ...type.body, color: colors.textMuted },
});
