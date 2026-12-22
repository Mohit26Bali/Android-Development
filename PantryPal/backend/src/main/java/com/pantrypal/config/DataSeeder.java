package com.pantrypal.config;

import com.pantrypal.entity.*;
import com.pantrypal.repository.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds a believable household on an empty database. Dates are relative to today so every expiry state
 * (fresh / expiring soon / expired / no expiry) is always on screen. Items are BACKDATED (ageDays) so the
 * freshness bars show a realistic spread instead of all being 100%.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private final PantryItemRepository pantry;
    private final ShoppingItemRepository shopping;
    private final ConsumptionLogRepository logs;
    private final AppUserRepository users;
    private final PasswordEncoder encoder;

    public DataSeeder(PantryItemRepository pantry, ShoppingItemRepository shopping, ConsumptionLogRepository logs,
                      AppUserRepository users, PasswordEncoder encoder) {
        this.pantry = pantry;
        this.shopping = shopping;
        this.logs = logs;
        this.users = users;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        if (pantry.count() > 0) return;

        // ---- Dairy & eggs ----   name, category, qty, unit, expires in (days), low-stock level, added (days ago)
        add("Full Cream Milk",     "Dairy",      "1",   "litre",  2,   "1",   6);  // expiring soon + low stock
        add("Greek Yogurt",        "Dairy",      "4",   "cups",   5,   "2",   9);
        add("Farm Eggs",           "Dairy",      "12",  "pcs",    14,  "6",   7);
        add("Salted Butter",       "Dairy",      "200", "g",      20,  "50",  10);
        add("Fresh Paneer",        "Dairy",      "250", "g",      3,   "100", 4);
        add("Cheddar Cheese",      "Dairy",      "200", "g",      30,  "50",  12);
        add("Mango Lassi",         "Dairy",      "2",   "bottle", -2,  null,  9);  // expired: nobody finished it
        // ---- Vegetables ----
        add("Baby Spinach",        "Vegetables", "250", "g",      3,   "100", 4);
        add("Vine Tomatoes",       "Vegetables", "6",   "pcs",    4,   "3",   3);
        add("Red Onions",          "Vegetables", "2",   "kg",     25,  "1",   5);
        add("Baby Potatoes",       "Vegetables", "1.5", "kg",     18,  "1",   6);
        add("Carrots",             "Vegetables", "500", "g",      9,   "250", 5);
        add("Cucumber",            "Vegetables", "2",   "pcs",    6,   "1",   2);
        add("Frozen Green Peas",   "Vegetables", "500", "g",      150, "200", 40);
        // ---- Fruits ----
        add("Kashmiri Apples",     "Fruits",     "6",   "pcs",    12,  "3",   4);
        add("Nagpur Oranges",      "Fruits",     "4",   "pcs",    1,   "2",   8);  // use it today or tomorrow
        add("Alphonso Mango",      "Fruits",     "2",   "pcs",    -1,  null,  7);  // overripe: expired
        // ---- Bakery ----
        add("Multigrain Bread",    "Bakery",     "1",   "loaf",   -1,  "1",   6);  // expired
        add("Pav Buns",            "Bakery",     "6",   "pcs",    2,   "3",   3);
        // ---- Meat ----
        add("Chicken Breast",      "Meat",       "500", "g",      1,   null,  2);
        add("Frozen Prawns",       "Meat",       "400", "g",      90,  null,  30);
        // ---- Grains & staples ----
        add("Basmati Rice",        "Grains",     "5",   "kg",     240, "1",   30);
        add("Whole Wheat Flour",   "Grains",     "3",   "kg",     120, "1",   20);
        add("Penne Pasta",         "Grains",     "500", "g",      200, "250", 25);
        add("Rolled Oats",         "Grains",     "750", "g",      170, "300", 35);
        add("Toor Dal",            "Grains",     "1",   "kg",     200, "500", 40);
        // ---- Pantry ----
        add("Olive Oil",           "Pantry",     "0.5", "litre",  300, "0.5", 60); // low stock
        add("Peanut Butter",       "Pantry",     "400", "g",      100, "100", 28);
        add("Cane Sugar",          "Pantry",     "1",   "kg",     365, "500", 45);
        add("Honey",               "Pantry",     "350", "g",      500, null,  50);
        // ---- Spices (many never expire) ----
        add("Iodised Salt",        "Spices",     "1",   "kg",     null, null, 90);
        add("Turmeric Powder",     "Spices",     "100", "g",      300, "30",  60);
        add("Cumin Seeds",         "Spices",     "80",  "g",      280, "30",  60);
        // ---- Sauces ----
        add("Tomato Ketchup",      "Sauces",     "1",   "bottle", 120, null,  45);
        add("Mango Pickle",        "Sauces",     "1",   "bottle", 200, null,  70);
        add("Mayonnaise",          "Sauces",     "1",   "bottle", 40,  null,  15);
        // ---- Beverages ----
        add("Assam Tea",           "Beverages",  "250", "g",      250, "100", 30);
        add("Orange Juice",        "Beverages",  "1",   "litre",  6,   null,  4);
        // ---- Snacks ----
        add("Masala Oats Cups",    "Snacks",     "5",   "pcs",    80,  "2",   15);
        add("Digestive Biscuits",  "Snacks",     "2",   "pack",   45,  "1",   12);

        // ---- Shopping list ----
        shop("Bananas",            "6",   "pcs",    false);
        shop("Ground Coffee",      "250", "g",      false);
        shop("Sourdough Bread",    "1",   "loaf",   false);
        shop("Dishwash Liquid",    "1",   "bottle", false);
        shop("Garlic",             "250", "g",      false);
        shop("Lemons",             "6",   "pcs",    false);
        shop("Dark Chocolate",     "1",   "pack",   true);
        shop("Paper Towels",       "2",   "pack",   true);

        // ---- History so the "saved from waste" card has a story ----
        log("Tomatoes", "Vegetables", true, 1);
        log("Cucumber", "Vegetables", true, 1);
        log("Chicken Thighs", "Meat", true, 2);
        log("Apples", "Fruits", true, 3);
        log("Paneer", "Dairy", true, 3);
        log("Coriander", "Vegetables", false, 4);
        log("Brown Bread", "Bakery", true, 5);
        log("Curd", "Dairy", true, 5);
        log("Lettuce", "Vegetables", false, 6);
        log("Eggs", "Dairy", true, 6);
        log("Capsicum", "Vegetables", true, 8);
        log("Grapes", "Fruits", true, 10);
    }

    /** Demo accounts (all share the household pantry). Password for all three: Pantry@123 . Only hashes are stored. */
    private void seedUsers() {
        if (users.count() > 0) return;
        String hash = encoder.encode("Pantry@123");
        users.save(new AppUser("Zoya Siddiqui", "zoya@pantrypal.demo", hash));
        users.save(new AppUser("Kabir Menon", "kabir@pantrypal.demo", hash));
        users.save(new AppUser("Tanvi Oberoi", "tanvi@pantrypal.demo", hash));
    }

    private void add(String n, String c, String q, String u, Integer inDays, String min, int ageDays) {
        PantryItem i = new PantryItem();
        i.setName(n); i.setCategory(c); i.setQuantity(new BigDecimal(q)); i.setUnit(u);
        i.setExpiryDate(inDays == null ? null : LocalDate.now().plusDays(inDays));
        i.setMinimumQuantity(min == null ? null : new BigDecimal(min));
        i.setCreatedAt(LocalDateTime.now().minusDays(ageDays));
        pantry.save(i);
    }

    private void shop(String n, String q, String u, boolean done) {
        ShoppingItem s = new ShoppingItem();
        s.setName(n); s.setQuantity(new BigDecimal(q)); s.setUnit(u); s.setPurchased(done);
        shopping.save(s);
    }

    private void log(String n, String c, boolean saved, int daysAgo) {
        logs.save(new ConsumptionLog(n, c, saved, LocalDateTime.now().minusDays(daysAgo)));
    }
}
