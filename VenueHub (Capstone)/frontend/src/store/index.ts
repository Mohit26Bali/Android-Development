/**
 * store/index.ts: the single door into the app-wide state.
 *
 * Layer:   store
 * Used by: hooks, screens and navigation, which write `import { useAuth } from "@/store"`
 * Why:     one import path, so nobody reaches into individual store files.
 */
export { AuthProvider, useAuth } from "./AuthContext";
