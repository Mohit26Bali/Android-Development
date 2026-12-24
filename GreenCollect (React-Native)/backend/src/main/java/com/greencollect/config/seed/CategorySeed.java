package com.greencollect.config.seed;

import org.springframework.stereotype.Component;

import com.greencollect.entity.WasteCategory;
import com.greencollect.repository.WasteCategoryRepository;

/** What is accepted. The colours stay apart for colour-blind people too (checked); the app picks black or white text. */
@Component
public class CategorySeed {

    private final WasteCategoryRepository categories;

    public CategorySeed(WasteCategoryRepository categories) {
        this.categories = categories;
    }

    void run() {
        add("PAPER", "Paper", "Clean, dry paper", "Newspapers, notebooks, office paper, books",
                "Keep it dry and tie it in a bundle. No tissues and no greasy paper.", "#708CFF", true);
        add("CARDBOARD", "Cardboard", "Boxes and cartons", "Delivery boxes, shoe boxes, egg trays",
                "Fold the boxes flat and take out foam and plastic. Food stains cannot be recycled.", "#E8963D", true);
        add("PLASTIC", "Plastic", "Bottles, containers and clean film", "Water bottles, shampoo bottles, milk packets",
                "Rinse, let it dry and press it flat. Leave the caps on.", "#BE001E", true);
        add("METAL", "Metal", "Cans and household metal", "Drink cans, food tins, old utensils",
                "Rinse the tins. Wrap sharp edges in paper and write a note.", "#495D6C", true);
        add("GLASS", "Glass", "Whole bottles and jars", "Jam jars, juice bottles",
                "Rinse and keep upright in a box. Tell us if something is broken.", "#1CCCB2", true);
        add("EWASTE", "E-waste", "Anything with a plug, a cable or a battery", "Old phones, chargers, keyboards, small batteries",
                "Keep it apart from everything else and do not take it apart. Tape over loose battery ends.", "#9C19BC", true);
        add("FOAM", "Thermocol", "Packing foam", "Foam from boxes", "Not accepted at the moment.", "#4B5A53", false);
    }

    private void add(String code, String name, String description, String examples, String handling, String color, boolean active) {
        categories.save(new WasteCategory(code, name, description, examples, handling, color, active));
    }
}
