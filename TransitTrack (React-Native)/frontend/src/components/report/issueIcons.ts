import type { IssueType } from "../../models/report";
import type { IconName } from "../common/Icon";

export const issueIcon: Record<IssueType, IconName> = {
  DELAY: "clock-alert-outline",
  OVERCROWDING: "account-group-outline",
  MISSED_STOP: "bus-alert",
  OTHER: "message-alert-outline",
};
