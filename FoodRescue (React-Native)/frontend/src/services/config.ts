// App configuration.
//
// The address of the Spring Boot backend. It is read from the environment variable
// EXPO_PUBLIC_API_URL (put it in a file named .env.local, see .env.example).
// Only variables that start with EXPO_PUBLIC_ are visible inside the app.
//
//   Android emulator -> http://10.0.2.2:8080     (10.0.2.2 is how the emulator sees your PC)
//   Real phone       -> http://<PC Wi-Fi IP>:8080 (phone and PC must be on the same Wi-Fi)
//
// If the variable is not set, the emulator address is used.
// A trailing "/" is removed so that paths like "/api/donations" never get a double slash.
export const API_URL: string = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:8080").replace(/\/+$/, "");

// How long to wait for the server before giving up (milliseconds). Photo uploads get longer.
export const REQUEST_TIMEOUT_MS = 15000;
export const UPLOAD_TIMEOUT_MS = 45000;

// Quick "demo login" buttons on the login screen. Hidden by default.
// Set EXPO_PUBLIC_SHOW_DEMO_LOGINS=true in .env.local to show them.
export const SHOW_DEMO_LOGINS: boolean = process.env.EXPO_PUBLIC_SHOW_DEMO_LOGINS === "true";
