package com.quickcart.quickcart_backend.config;

import com.quickcart.quickcart_backend.model.Product;
import com.quickcart.quickcart_backend.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

// Inserts the starter catalog the first time the app runs against an empty table
@Configuration
public class DataSeeder {

    // Pictures from Pexels (https://www.pexels.com), free to use. Used to fill in
    // products that have no picture yet. Matched by exact product name.
    private static final Map<String, Long> PICTURES = Map.ofEntries(
            Map.entry("Wireless Mouse", 7151696L),
            Map.entry("Mechanical Keyboard", 5380584L),
            Map.entry("USB-C Hub", 4195404L),
            Map.entry("Bluetooth Headphones", 7241360L),
            Map.entry("Laptop Stand", 4792712L),
            Map.entry("Webcam HD", 6937870L),
            Map.entry("Power Bank 20000mAh", 4072683L),
            Map.entry("Smart Watch", 39853428L),
            Map.entry("Portable Mini Air Purifier", 32079707L),
            Map.entry("Samsung Galaxy S24 5G", 47261L),
            Map.entry("Motorola Edge 70", 215583L),
            Map.entry("HP 15 Intel Core 5", 11129922L),
            Map.entry("HP OmniBook 5", 1128207L),
            Map.entry("Samsung S21 FE 5G", 6901037L),
            Map.entry("Portable Mini Projector", 19374140L),
            Map.entry("Aurora Galaxy Projector", 7296478L),
            Map.entry("Smart Self-Watering Planter", 9032130L),
            Map.entry("Motorola G-52 Android Phone", 336948L));

    private static String pexels(long id) {
        return "https://images.pexels.com/photos/" + id + "/pexels-photo-" + id
                + ".jpeg?auto=compress&cs=tinysrgb&h=350";
    }

    // Runs after the catalog is seeded. Only touches products with no picture,
    // so a picture an admin has set is never replaced
    @Bean
    @Order(2)
    CommandLineRunner fillProductPictures(ProductRepository repository) {
        return args -> {
            List<Product> missing = repository.findAll().stream()
                    .filter(p -> p.getImageUrl() == null && PICTURES.containsKey(p.getName()))
                    .toList();
            missing.forEach(p -> p.setImageUrl(pexels(PICTURES.get(p.getName()))));
            if (!missing.isEmpty()) repository.saveAll(missing);
        };
    }

    @Bean
    @Order(1)
    CommandLineRunner seedProducts(ProductRepository repository) {
        return args -> {
            if (repository.count() > 0) return;

            List<Product> products = List.of(
                new Product("Wireless Mouse", BigDecimal.valueOf(799), "Accessories",
                    "A comfortable ergonomic mouse with a precise optical sensor and a long-lasting battery. Connects instantly through a 2.4 GHz USB receiver.",
                    List.of("2.4 GHz wireless", "1600 DPI optical sensor", "12 month battery life")),
                new Product("Mechanical Keyboard", BigDecimal.valueOf(2499), "Accessories",
                    "Full-size mechanical keyboard with tactile blue switches, durable keycaps and a sturdy metal top plate.",
                    List.of("Tactile blue switches", "N-key rollover", "Detachable USB-C cable")),
                new Product("USB-C Hub", BigDecimal.valueOf(1250), "Accessories",
                    "Turn one USB-C port into many. HDMI output, card reader and multiple USB ports in a compact aluminium body.",
                    List.of("4K HDMI output", "3 x USB 3.0 ports", "SD / microSD reader")),
                new Product("Bluetooth Headphones", BigDecimal.valueOf(1999), "Audio",
                    "Over-ear wireless headphones with deep bass, soft ear cushions and up to 30 hours of playback on a single charge.",
                    List.of("Bluetooth 5.3", "30 hour battery", "Built-in microphone")),
                new Product("Laptop Stand", BigDecimal.valueOf(999), "Accessories",
                    "Adjustable aluminium laptop stand that improves posture and airflow. Folds flat for easy carrying.",
                    List.of("6 height levels", "Fits 10-17 inch laptops", "Foldable design")),
                new Product("Webcam HD", BigDecimal.valueOf(1499), "Video",
                    "1080p webcam with auto light correction and a built-in noise reducing microphone. Plug and play on any computer.",
                    List.of("1080p at 30 fps", "Auto light correction", "Privacy shutter")),
                new Product("Power Bank 20000mAh", BigDecimal.valueOf(1799), "Power",
                    "High capacity power bank with fast charging support. Charges two devices at once.",
                    List.of("20000 mAh", "22.5W fast charging", "Dual USB output")),
                new Product("Smart Watch", BigDecimal.valueOf(3499), "Wearables",
                    "Fitness focused smart watch with heart rate tracking, sleep monitoring and phone notifications.",
                    List.of("AMOLED display", "Heart rate monitor", "7 day battery"))
            );
            products.forEach(p -> p.setStockQuantity(20));
            repository.saveAll(products);
        };
    }
}
