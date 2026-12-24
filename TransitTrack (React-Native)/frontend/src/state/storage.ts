import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage } from "zustand/middleware";

/** Raise this when the server gets a different network: saved routes and stops would then mean other places. */
export const NETWORK_VERSION = 1;

/** Where the small stores keep their data on the phone. */
export const phoneStorage = createJSONStorage(() => AsyncStorage);
