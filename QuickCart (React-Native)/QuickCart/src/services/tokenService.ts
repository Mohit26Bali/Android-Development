import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "quickcart_auth_token";
const USER_KEY = "quickcart_user";

// The signed-in user, saved at login so screens can say "Welcome, name"
export type SavedUser = {
  userId: number;
  name: string;
  email: string;
  role: string;
};

// Save JWT securely
export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

// Retrieve JWT
export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

// Remove JWT during logout
export async function removeToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

// Save the user profile that came with the login
export async function saveUser(user: SavedUser): Promise<void> {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

// Read the saved profile. Null when nobody is saved or it cannot be read.
export async function getUser(): Promise<SavedUser | null> {
  const text = await SecureStore.getItemAsync(USER_KEY);
  if (!text) return null;
  try {
    return JSON.parse(text) as SavedUser;
  } catch {
    return null;
  }
}

// Logout: forget both the token and the profile
export async function removeSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}
