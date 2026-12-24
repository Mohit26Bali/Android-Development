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

// How long to wait for the server before giving up (milliseconds).
export const REQUEST_TIMEOUT_MS = 15000;

// Quick "demo login" buttons on the login screen. On by default for the hackathon demo.
// Set EXPO_PUBLIC_SHOW_DEMO_LOGINS=false to hide them.
export const SHOW_DEMO_LOGINS: boolean = process.env.EXPO_PUBLIC_SHOW_DEMO_LOGINS !== "false";
