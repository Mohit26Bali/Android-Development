package com.venuehub.dto.response;

/**
 * One picture in a facility's gallery. url is relative to the server. The main photo comes first with cover true and id
 * null (it is replaced, not deleted, through the main-photo endpoint); the extra pictures have an id the administrator can delete.
 */
public record GalleryPhotoResponse(Long id, String url, boolean cover) {
}
