import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { DESCRIPTION_MAX, issueText, type IssueType, type NewReport } from "../models/report";
import { ApiError, messageOf } from "../services/ApiError";
import { createReport } from "../services/reports";
import { useOutbox } from "../state/outboxStore";
import { haptic } from "../utils/haptics";
import { newKey } from "../utils/newKey";

interface Names {
  routeNumber: string;
  routeColor: string;
  stopName: string;
}

export interface SentReport {
  id: number | null; // null = saved on the phone, not sent yet
  message: string;
  color: string;
}

/** Everything the report form does apart from drawing it. */
export function useReportForm(initial: { routeId?: number; stopId?: number }, onSent: (sent: SentReport) => void) {
  const client = useQueryClient();
  const [routeId, setRouteId] = useState(initial.routeId);
  const [stopId, setStopId] = useState(initial.stopId);
  const [issueType, setIssueType] = useState<IssueType>();
  const [delayMinutes, setDelayMinutes] = useState<number | null>(null);
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  // One key per form: pressing Send again after a timeout cannot create a second report
  const clientKey = useRef(newKey()).current;

  const clear = (field: string) => setErrors(({ [field]: _, ...rest }) => rest);
  const isDraft = Object.values(issueText).some((t) => t.draft === description) || !description.trim();

  const mutation = useMutation({
    mutationFn: (v: { report: NewReport } & Names) => createReport(v.report),
    onSuccess: ({ message, report }) => {
      haptic.success();
      void client.invalidateQueries({ queryKey: ["reports"] });
      void client.invalidateQueries({ queryKey: ["routes"] });
      onSent({ id: report.id, message, color: report.routeColor });
    },
    onError: (error, { report, ...names }) => {
      if (error instanceof ApiError && error.offline) {
        useOutbox.getState().add({ report, ...names, writtenAt: new Date().toISOString(), problem: null });
        onSent({ id: null, message: "You are offline. It will be sent by itself as soon as the server can be reached.", color: names.routeColor });
        return;
      }
      haptic.problem();
      setErrors(error instanceof ApiError ? error.fieldErrors : {});
      setProblem(messageOf(error));
    },
  });

  return {
    routeId, stopId, issueType, delayMinutes, description, errors, problem,
    sending: mutation.isPending,
    dirty: !!issueType || !!description.trim(),
    chooseRoute(id: number) {
      if (id !== routeId) setStopId(undefined); // stops belong to a route
      setRouteId(id);
      clear("routeId");
    },
    chooseStop(id: number) {
      setStopId(id);
      clear("stopId");
    },
    chooseIssue(next: IssueType) {
      setIssueType(next);
      if (next !== "DELAY") setDelayMinutes(null);
      if (isDraft) setDescription(issueText[next].draft); // never overwrite the rider's own words
      clear("issueType");
      clear("description");
    },
    setDelayMinutes,
    changeDescription(text: string) {
      setDescription(text);
      clear("description");
    },
    submit(names: Names) {
      const found: Record<string, string> = {};
      if (!routeId) found.routeId = "Choose a route";
      if (!stopId) found.stopId = "Choose a stop";
      if (!issueType) found.issueType = "Choose what went wrong";
      if (!description.trim()) found.description = "Describe what happened";
      if (description.trim().length > DESCRIPTION_MAX) found.description = `At most ${DESCRIPTION_MAX} characters`;
      setErrors(found);
      setProblem(null);
      if (Object.keys(found).length > 0) {
        haptic.problem();
        return;
      }
      mutation.mutate({
        report: { routeId: routeId!, stopId: stopId!, issueType: issueType!, description: description.trim(), delayMinutes, clientKey },
        ...names,
      });
    },
  };
}
