package com.foodrescue.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.foodrescue.entity.Donation;
import com.foodrescue.entity.DonationPhoto;
import com.foodrescue.repository.DonationPhotoRepository;
import com.foodrescue.repository.DonationRepository;
import com.foodrescue.security.CurrentUser;

/**
 * Stores and serves the donor's photo of the food. Only real JPEG, PNG or WebP pictures are accepted.
 * The pictures are files in one folder (app.photos.dir, "uploads/photos" by default); the database
 * only remembers which file belongs to which donation.
 */
@Service
public class PhotoService {

    private static final int MAX_BYTES = 5 * 1024 * 1024;

    /** A picture read back for sending to the app. */
    public record Stored(String contentType, byte[] data) {
    }

    private final DonationRepository donations;
    private final DonationPhotoRepository photos;
    private final Path folder;

    public PhotoService(DonationRepository donations, DonationPhotoRepository photos,
                        @Value("${app.photos.dir:uploads/photos}") String folder) {
        this.donations = donations;
        this.photos = photos;
        this.folder = Path.of(folder).toAbsolutePath().normalize();
    }

    /** Only the donor who created the donation can attach (or replace) its photo. */
    @Transactional // also needed here: the call below stays inside this transaction
    public void store(Long donationId, CurrentUser current, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a photo");
        }
        try {
            store(donationId, current, file.getBytes());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The photo could not be read");
        }
    }

    /** The picture as raw bytes (what the phone app sends). Same checks as the form upload. */
    @Transactional
    public void store(Long donationId, CurrentUser current, byte[] data) {
        Donation donation = donations.findById(donationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Donation not found"));
        if (!donation.getDonor().getId().equals(current.id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only add a photo to your own donation");
        }
        if (data == null || data.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a photo");
        }
        if (data.length > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE,
                    "That photo is too large. Please choose one under 5 MB.");
        }
        String type = detectType(data);
        if (type == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "That file is not a photo we can use. Please choose a JPEG, PNG or WebP picture.");
        }
        save(donationId, type, data);
        donation.setHasPhoto(true);
    }

    /** Writes the file and remembers it. Used for uploads and for the demo photos. */
    @Transactional
    public void save(Long donationId, String contentType, byte[] data) {
        String fileName = donationId + "." + extension(contentType);
        try {
            Files.createDirectories(folder);
            Files.write(folder.resolve(fileName), data);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "The photo could not be saved on the server. Please try again.");
        }
        photos.findById(donationId).ifPresentOrElse(existing -> {
            if (!existing.getFileName().equals(fileName)) {
                deleteQuietly(existing.getFileName()); // replaced by a picture of another type
            }
            existing.replace(contentType, fileName);
        }, () -> photos.save(new DonationPhoto(donationId, contentType, fileName)));
    }

    @Transactional(readOnly = true)
    public Stored load(Long donationId) {
        DonationPhoto photo = photos.findById(donationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This donation has no photo"));
        try {
            return new Stored(photo.getContentType(), Files.readAllBytes(folder.resolve(photo.getFileName())));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "This donation has no photo");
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
        if (d.length >= 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (d.length >= 8 && (d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') {
            return "image/png";
        }
        if (d.length >= 12 && d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
                && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
