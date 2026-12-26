/**
 * health.ts: the shape of the server's health answer.
 *
 * Layer:   model
 * Used by: healthService.ts
 * Why:     the backend's GET /api/v1/health answers {"status":"UP","time":"..."}.
 */
export interface Health {
  status: string;
  time: string;
}
