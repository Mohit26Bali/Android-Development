/**
 * BiometricPasswordSheet.tsx: asks for the password before fingerprint sign-in is switched on.
 *
 * Layer:   component
 * Uses:    BottomSheet, TextField, Button, StatusBanner, theme
 * Used by: AccountScreen
 * Why:     the saved login must be a real one, so the password is checked with the server first. It is saved only on the
 *          phone, in secure storage, and deleted when the switch goes off.
 */
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { TextField } from "@/components/common/TextField";
import { colors, space, type } from "@/theme";

interface Props {
  visible: boolean;
  error: string | null;
  saving: boolean;
  onConfirm: (password: string) => void;
  onClose: () => void;
}

export function BiometricPasswordSheet({ visible, error, saving, onConfirm, onClose }: Props) {
  const [password, setPassword] = useState("");
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.box}>
        <Text style={styles.title}>Turn on fingerprint sign-in</Text>
        <Text style={styles.body}>Type your password once. It is kept only on this phone, in its secure storage.</Text>
        <TextField label="Password" value={password} onChangeText={setPassword} secure autoCapitalize="none" autoComplete="current-password" />
        {error ? <StatusBanner tone="danger" message={error} /> : null}
        <Button label="Turn on" onPress={() => onConfirm(password)} loading={saving} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  box: { padding: space[4], paddingBottom: space[5], gap: space[3] },
  title: { ...type.heading, color: colors.text },
  body: { ...type.body, color: colors.textMuted },
});
