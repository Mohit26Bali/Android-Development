package com.campusconnect.service;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.campusconnect.entity.AppUser;
import com.campusconnect.entity.ItemPhoto;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.LostFoundItem;
import com.campusconnect.entity.ReportType;
import com.campusconnect.repository.ItemRepository;
import com.campusconnect.repository.PhotoRepository;

/** One picture of a found item, only for the desk. A public picture would show everybody how to claim it. */
@Service
public class PhotoService {

    public static final int MAX_BYTES = 6 * 1024 * 1024;
    private static final int MAX_SIDE = 1600;
    private static final long MAX_PIXELS = 60_000_000;

    private final PhotoRepository photos;
    private final ItemRepository items;
    private final AccountService accounts;

    public PhotoService(PhotoRepository photos, ItemRepository items, AccountService accounts) {
        this.photos = photos;
        this.items = items;
        this.accounts = accounts;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void save(Long userId, Long id, String reference, byte[] upload) {
        AppUser user = accounts.find(userId);
        LostFoundItem i = items.lockById(id).orElseThrow(ItemService::notFound);
        if (!ItemService.provesGuest(i, reference) && !ItemService.isReporter(i, user)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the finder can add a photo.");
        }
        if (i.getReportType() != ReportType.FOUND || i.getStatus() != ItemStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Photos are only for found items that are still open.");
        }
        photos.save(new ItemPhoto(id, clean(upload)));
        i.setHasPhoto(true);
    }

    @Transactional(readOnly = true)
    public byte[] read(Long id) {
        return photos.findById(id).map(ItemPhoto::getJpeg)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "There is no photo"));
    }

    void delete(LostFoundItem i) {
        if (i.isHasPhoto()) {
            photos.deleteById(i.getId());
            i.setHasPhoto(false);
        }
    }

    /**
     * Draws the picture again as a new JPEG. That proves it is a picture, makes it smaller, and leaves out everything
     * hidden in the file, such as the place where it was taken.
     */
    static byte[] clean(byte[] upload) {
        try {
            BufferedImage source = decode(upload);
            double scale = Math.min(1, (double) MAX_SIDE / Math.max(source.getWidth(), source.getHeight()));
            int width = Math.max(1, (int) Math.round(source.getWidth() * scale));
            int height = Math.max(1, (int) Math.round(source.getHeight() * scale));
            BufferedImage out = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = out.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.drawImage(source, 0, 0, width, height, Color.WHITE, null);
            g.dispose();
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            ImageIO.setUseCache(false); // in memory, no temporary files
            ImageIO.write(out, "jpg", bytes);
            return bytes.toByteArray();
        } catch (IOException | RuntimeException e) {
            throw notAPicture();
        }
    }

    private static BufferedImage decode(byte[] upload) throws IOException {
        ImageIO.setUseCache(false);
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(upload))) {
            ImageReader reader = ImageIO.getImageReaders(in).next();
            try {
                reader.setInput(in);
                // A tiny file can unpack to gigabytes, so look at its size before opening it
                if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
                    throw notAPicture();
                }
                return reader.read(0);
            } finally {
                reader.dispose();
            }
        }
    }

    private static ResponseStatusException notAPicture() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "This is not a photo we can use. Send a JPEG or PNG.");
    }
}
