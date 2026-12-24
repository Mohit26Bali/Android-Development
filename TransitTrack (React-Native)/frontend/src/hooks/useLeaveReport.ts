import { StackActions, useNavigation, usePreventRemove } from "@react-navigation/native";
import { useEffect } from "react";
import { Alert, Platform } from "react-native";

import type { SentReport } from "./useReportForm";

/** Asks before throwing away what was typed, and moves on to the confirmation once the report is sent. */
export function useLeaveReport(dirty: boolean, sent: SentReport | null) {
  const navigation = useNavigation();

  usePreventRemove(dirty && !sent, ({ data }) => {
    const leave = () => navigation.dispatch(data.action);
    if (Platform.OS === "web") {
      if (window.confirm("Discard this report?")) leave(); // Alert does nothing in a browser
      return;
    }
    Alert.alert("Discard this report?", "It has not been sent.", [
      { text: "Keep writing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: leave },
    ]);
  });

  useEffect(() => {
    if (sent) navigation.dispatch(StackActions.replace("ReportSent", sent));
  }, [sent, navigation]);
}
