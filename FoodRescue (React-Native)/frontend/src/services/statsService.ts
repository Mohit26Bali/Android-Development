import { Stats } from "../models/stats";
import { request } from "./api";

export const getStats = () => request<Stats>("GET", "/api/stats");
