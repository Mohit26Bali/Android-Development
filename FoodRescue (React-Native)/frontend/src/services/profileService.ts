import { Profile } from "../models/profile";
import { request } from "./api";

export const getProfile = () => request<Profile>("GET", "/api/users/me");
