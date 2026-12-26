/**
 * usageOptions.ts: the six "what will you use VenueHub for?" choices, with the words shown on screen.
 *
 * Layer:   util (plain data)
 * Uses:    models/profile (the UsageType values the backend accepts)
 * Used by: InterestsScreen, which draws one card per option
 * Why:     the six choices map onto the three kinds of facility (court, room, hall), so they can later put the
 *          right facilities first on the home screen. The `type` values must match the backend's UsageType enum.
 */
import { UsageType } from "../models/profile";

export interface UsageOption {
  type: UsageType;
  title: string;
  hint: string;
}

export const USAGE_OPTIONS: readonly UsageOption[] = [
  { type: "SPORTS_FITNESS", title: "Sports and fitness", hint: "Courts for badminton and games" },
  { type: "MEETINGS", title: "Meetings", hint: "Rooms for teams and calls" },
  { type: "EVENTS_PARTIES", title: "Events and parties", hint: "Halls for gatherings" },
  { type: "CLASSES_WORKSHOPS", title: "Classes and workshops", hint: "Lessons, training and groups" },
  { type: "STUDY_PRACTICE", title: "Study or practice", hint: "Quiet space to focus or rehearse" },
  { type: "OTHER", title: "Something else", hint: "Anything that is not listed" },
];
