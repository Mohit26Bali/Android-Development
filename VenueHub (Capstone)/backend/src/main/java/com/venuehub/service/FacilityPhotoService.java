package com.venuehub.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityPhoto;
import com.venuehub.repository.FacilityPhotoRepository;
import com.venuehub.repository.FacilityRepository;

/**
 * Stores and serves a facility's photo. Only real JPEG, PNG or WebP pictures are accepted.
 * The pictures are files in one folder (app.photos.dir); the database only remembers which file
 * belongs to which facility. Who may upload is decided in SecurityConfig (administrators only).
 */
@Service
public class FacilityPhotoService {

    private static final int MAX_BYTES = 5 * 1024 * 1024;

    /** A picture read back for sending to the app. */
    public record Stored(String contentType, byte[] data) {
    }

    private final FacilityRepository facilities;
    private final FacilityPhotoRepository photos;
    private final Path folder;

    public FacilityPhotoService(FacilityRepository facilities, FacilityPhotoRepository photos,
                                @Value("${app.photos.dir:uploads/photos}") String folder) {
        this.facilities = facilities;
        this.photos = photos;
        this.folder = Path.of(folder).toAbsolutePath().normalize();
    }

    @Transactional
    public void store(Long facilityId, byte[] data) {
        Facility facility = facilities.findById(facilityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        if (data == null || data.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a photo");
        }
        if (data.length > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "That photo is too large. Please choose one under 5 MB.");
        }
        String type = detectType(data);
        if (type == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "That file is not a photo we can use. Please choose a JPEG, PNG or WebP picture.");
        }
        String fileName = facilityId + "." + extension(type);
        try {
            Files.createDirectories(folder);
            Files.write(folder.resolve(fileName), data);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "The photo could not be saved on the server. Please try again.");
        }
        photos.findById(facilityId).ifPresentOrElse(existing -> {
            if (!existing.getFileName().equals(fileName)) deleteQuietly(existing.getFileName()); // replaced by another type
            existing.replace(type, fileName);
        }, () -> photos.save(new FacilityPhoto(facilityId, type, fileName)));
        facility.setHasPhoto(true);
    }

    @Transactional(readOnly = true)
    public Stored load(Long facilityId) {
        FacilityPhoto photo = photos.findById(facilityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This facility has no photo"));
        try {
            return new Stored(photo.getContentType(), Files.readAllBytes(folder.resolve(photo.getFileName())));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "This facility has no photo");
        }
    }

    private void deleteQuietly(String fileName) {
        try {
            Files.deleteIfExists(folder.resolve(fileName));
        } catch (IOException ignored) {
            // an old file left behind is harmless
        }
    }

    private static String extension(String contentType) {
        return switch (contentType) {
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> "jpg";
        };
    }

    /** Looks at the first bytes of the file, not at the name or the type the sender claims. */
    static String detectType(byte[] d) {
        if (d.length >= 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (d.length >= 8 && (d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') return "image/png";
        if (d.length >= 12 && d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
                && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') return "image/webp";
        return null;
    }
}
