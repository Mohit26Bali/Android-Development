import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage } from "zustand/middleware";

/** Where the small stores keep their data on the phone. */
export const phoneStorage = createJSONStorage(() => AsyncStorage);
