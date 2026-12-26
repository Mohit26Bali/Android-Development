/**
 * Route: the root layout (wraps every screen).
 *
 * Layer:   route (file-based routing: the file name and folder are the address)
 * Links:   shows navigation/RootLayout, which holds fonts, splash screen, sign-in state and the protected stacks
 * Why:     route files are deliberately one line. Expo Router needs the files to exist in app/, but all the
 *          real code lives in src/, in layers.
 */
export { RootLayout as default } from "@/navigation";
