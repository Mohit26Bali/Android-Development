import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

import { messageOf } from "../../services/ApiError";
import { cleanServerUrl, defaultServerUrl } from "../../services/config";
import { testServer } from "../../services/pickups";
import { useSettings } from "../../state/settingsStore";
import { space } from "../../theme/tokens";
import { Button } from "../common/Button";
import { Field } from "../common/Field";

export function ServerAddress() {
  const client = useQueryClient();
  const { serverUrl, set } = useSettings();
  const [text, setText] = useState(serverUrl || defaultServerUrl());
  const save = useMutation({
    mutationFn: async () => {
      const url = cleanServerUrl(text);
      if (!url) throw new Error("bad address");
      const found = await testServer(url); // only an address that answers is saved
      // Keep following the PC's address if this is the one Expo already gives us
      set({ serverUrl: url === defaultServerUrl() ? "" : url });
      setText(url);
      await client.resetQueries();
      return found.length;
    },
  });
  const problem = save.error && (cleanServerUrl(text) ? messageOf(save.error) : "This is not an address. Example: 192.168.1.20:8090");
  return (
    <View style={{ gap: space.m, paddingTop: space.s }}>
      <Field
        label="Server address"
        value={text}
        onChangeText={(t) => {
          setText(t);
          save.reset();
        }}
        error={problem || undefined}
        hint={save.isSuccess ? `Connected. ${save.data} materials found.` : "The PC that runs the backend."}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Button kind="secondary" label="Test and save" busy={save.isPending} onPress={() => save.mutate()} />
    </View>
  );
}
