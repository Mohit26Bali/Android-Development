// The numbers in the impact strip. They match the backend's StatsResponse.
export interface Stats {
  donationsRescued: number; // donations that were collected
  organisationsHelped: number; // different organisations that collected food
  availableNow: number; // open donations that can be reserved right now
}
