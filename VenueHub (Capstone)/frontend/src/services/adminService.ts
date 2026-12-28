/**
 * adminService.ts: the administrator's calls to the backend.
 *
 * Layer:   service
 * Uses:    api.ts, models/admin.ts, models/booking.ts
 * Used by: useAdminReservations, useBlocks, useBlockForm, useAdminCancel, useAdminFacilities, useFacilityEditor,
 *          useAdminPurposes, usePurposeEditor, useFacilityPhoto, useAdminSlots
 * Why:     every path here starts with /admin, which the backend allows for administrators only (a member's token
 *          gets 403). Hiding these screens from members is for convenience; the backend is what enforces it.
 */
import { AdminPurpose, AdminSlot, Block, BlockInput, FacilityBody, PurposeBody, ReservationPage, StatusFilter } from "../models/admin";
import { Reservation } from "../models/booking";
import { FacilityResponse } from "../models/facility";
import { PhotoPart } from "../utils/photoUpload";
import { request } from "./api";
import { UPLOAD_TIMEOUT_MS } from "./config";

const PAGE_SIZE = 50;

/** GET /admin/reservations: everyone's bookings, newest slot first, with the member's name. */
export function listAllReservations(status: StatusFilter): Promise<ReservationPage> {
  const filter = status === "ALL" ? "" : `&status=${status}`;
  return request<ReservationPage>("GET", `/admin/reservations?page=0&size=${PAGE_SIZE}${filter}`);
}

/** PATCH /admin/reservations/{id}/cancel: cancels any booking, with no cutoff. The member is told. */
export function cancelAsAdmin(id: number): Promise<Reservation> {
  return request<Reservation>("PATCH", `/admin/reservations/${id}/cancel`);
}

/** GET /admin/facility-blocks?facilityId=: the blocks of one facility, latest first. */
export function listBlocks(facilityId: number): Promise<Block[]> {
  return request<Block[]>("GET", `/admin/facility-blocks?facilityId=${facilityId}`);
}

/** POST /admin/facility-blocks. A 409 means a confirmed booking falls inside the period. */
export function createBlock(input: BlockInput): Promise<Block> {
  return request<Block>("POST", "/admin/facility-blocks", { ...input, reason: input.reason.trim() });
}

/** DELETE /admin/facility-blocks/{id}: the period can be booked again. */
export async function removeBlock(id: number): Promise<void> {
  await request<null>("DELETE", `/admin/facility-blocks/${id}`);
}

/** GET /admin/facilities: every facility, with the switched-off ones. */
export function listAdminFacilities(): Promise<FacilityResponse[]> {
  return request<FacilityResponse[]>("GET", "/admin/facilities");
}

/** POST /admin/facilities (id null: make one, its slots are made at once) or PUT /admin/facilities/{id} (change it). */
export function saveFacility(id: number | null, body: FacilityBody): Promise<FacilityResponse> {
  return id === null ? request<FacilityResponse>("POST", "/admin/facilities", body) : request<FacilityResponse>("PUT", `/admin/facilities/${id}`, body);
}

/** GET /admin/purposes: every booking purpose, with the switched-off ones. */
export function listAdminPurposes(): Promise<AdminPurpose[]> {
  return request<AdminPurpose[]>("GET", "/admin/purposes");
}

/** POST /admin/purposes (id null) or PUT /admin/purposes/{id}. A name already in use is a 409 on the name field. */
export function savePurpose(id: number | null, body: PurposeBody): Promise<AdminPurpose> {
  return id === null ? request<AdminPurpose>("POST", "/admin/purposes", body) : request<AdminPurpose>("PUT", `/admin/purposes/${id}`, body);
}

/** POST /admin/facilities/{id}/photo: the picture as raw bytes. The server checks the real file type (JPEG, PNG or WebP, up to 5 MB). */
export function uploadFacilityPhoto(id: number, photo: PhotoPart): Promise<FacilityResponse> {
  return request<FacilityResponse>("POST", `/admin/facilities/${id}/photo`, photo.bytes, UPLOAD_TIMEOUT_MS, photo.type);
}

/** GET /admin/facilities/{id}/slots?date=: every hour of a facility on a day, with who holds it or why it is blocked or closed. */
export function listAdminSlots(facilityId: number, dateKey: string): Promise<AdminSlot[]> {
  return request<AdminSlot[]>("GET", `/admin/facilities/${facilityId}/slots?date=${dateKey}`);
}

/** POST /admin/slots: makes slots for `days` days in a row from `dateKey`. Days that already have them are left alone. Returns how many were made. */
export async function createSlots(facilityId: number, dateKey: string, days: number): Promise<number> {
  return (await request<{ created: number }>("POST", "/admin/slots", { facilityId, date: dateKey, days })).created;
}
