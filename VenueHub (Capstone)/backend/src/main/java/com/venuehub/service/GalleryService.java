package com.venuehub.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.dto.response.GalleryPhotoResponse;
import com.venuehub.entity.Facility;
import com.venuehub.entity.GalleryPhoto;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.GalleryPhotoRepository;

/**
 * The extra pictures of a facility (its gallery), next to the one main photo that FacilityPhotoService keeps.
 *
 * Rules: at most 8 extra pictures; real JPEG, PNG or WebP only (decided from the first bytes, like the main photo); under 5 MB.
 * Files live in the same photo folder as the main photos, named after the row id.
 *
 * Linked to: FacilityController (the public list and picture), AdminController (add, delete), FacilitySeed (sample pictures).
 */
@Service
public class GalleryService {

    static final int MAX_EXTRA = 8;
    private static final int MAX_BYTES = 5 * 1024 * 1024;

    public record Stored(String contentType, byte[] data) {
    }

    private final GalleryPhotoRepository gallery;
    private final FacilityRepository facilities;
    private final Path folder;

    public GalleryService(GalleryPhotoRepository gallery, FacilityRepository facilities, @Value("${app.photos.dir:uploads/photos}") String folder) {
        this.gallery = gallery;
        this.facilities = facilities;
        this.folder = Path.of(folder).toAbsolutePath().normalize();
    }

    /** The main photo (if any) first, then the extras in the order they were added. */
    @Transactional(readOnly = true)
    public List<GalleryPhotoResponse> list(Long facilityId) {
        Facility facility = facilities.findById(facilityId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        List<GalleryPhotoResponse> all = new ArrayList<>();
        if (facility.isHasPhoto()) all.add(new GalleryPhotoResponse(null, "/api/v1/facilities/" + facilityId + "/photo", true));
        gallery.findByFacilityIdOrderByIdAsc(facilityId)
                .forEach(p -> all.add(new GalleryPhotoResponse(p.getId(), "/api/v1/facilities/" + facilityId + "/gallery/" + p.getId(), false)));
        return all;
    }

    @Transactional
    public GalleryPhotoResponse add(Long facilityId, byte[] data) {
        facilities.findById(facilityId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        if (data == null || data.length == 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a photo");
        if (data.length > MAX_BYTES) throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "That photo is too large. Please choose one under 5 MB.");
        String type = FacilityPhotoService.detectType(data);
        if (type == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "That file is not a photo we can use. Please choose a JPEG, PNG or WebP picture.");
        if (gallery.countByFacilityId(facilityId) >= MAX_EXTRA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A facility can have up to " + MAX_EXTRA + " extra photos. Delete one first.");
        }
        GalleryPhoto row = gallery.save(new GalleryPhoto(facilityId, type));
        row.setFileName("g" + row.getId() + "." + (type.equals("image/png") ? "png" : type.equals("image/webp") ? "webp" : "jpg"));
        try {
            Files.createDirectories(folder);
            Files.write(folder.resolve(row.getFileName()), data);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "The photo could not be saved on the server. Please try again.");
        }
        return new GalleryPhotoResponse(row.getId(), "/api/v1/facilities/" + facilityId + "/gallery/" + row.getId(), false);
    }

    @Transactional(readOnly = true)
    public Stored load(Long facilityId, Long photoId) {
        GalleryPhoto p = gallery.findById(photoId).filter(g -> g.getFacilityId().equals(facilityId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found"));
        try {
            return new Stored(p.getContentType(), Files.readAllBytes(folder.resolve(p.getFileName())));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found");
        }
    }

    @Transactional
    public void delete(Long facilityId, Long photoId) {
        GalleryPhoto p = gallery.findById(photoId).filter(g -> g.getFacilityId().equals(facilityId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found"));
        gallery.delete(p);
        try {
            Files.deleteIfExists(folder.resolve(p.getFileName()));
        } catch (IOException ignored) {
            // a file left behind is harmless
        }
    }
}
