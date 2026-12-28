/**
 * navigation/index.ts: the single door into the navigation layer.
 *
 * Layer:   navigation
 * Used by: app/_layout.tsx
 * Why:     route files import from here only, so they never reach into the layer's internals.
 */
export { HomeRoute } from "./HomeRoute";
export { RoleTabs } from "./RoleTabs";
export { RootLayout } from "./RootLayout";
