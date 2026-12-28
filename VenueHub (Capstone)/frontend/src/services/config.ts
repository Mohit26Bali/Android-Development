/**
 * config.ts: where the backend is and how long to wait for it.
 *
 * Layer:   service (settings)
 * Used by: api.ts (the address and timeout), demo-login switch in LoginScreen
 * Why:     the address changes with the device (emulator, real phone), so it comes from the
 *          EXPO_PUBLIC_API_URL setting (see .env.example and scripts/start-phone.ps1). Only names that
 *          start with EXPO_PUBLIC_ are visible inside the app, so nothing secret belongs here.
 */

/** The backend address, without a trailing slash. 10.0.2.2 is how the Android emulator reaches this PC. */
export const API_URL: string = (process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:8090").replace(/\/+$/, "");

/** Every endpoint starts with this (the backend's version prefix). */
export const API_PREFIX = "/api/v1";

/** How long to wait for an answer before giving up, in milliseconds. */
export const REQUEST_TIMEOUT_MS = 15000;

/** Show the demo accounts on the sign-in screen? Off unless explicitly switched on. */
export const SHOW_DEMO_LOGINS: boolean = process.env.EXPO_PUBLIC_SHOW_DEMO_LOGINS === "true";

// A photo upload may take a while on a slow connection, so it gets longer than an ordinary call.
export const UPLOAD_TIMEOUT_MS = 45000;
