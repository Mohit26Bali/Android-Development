package com.campusconnect.entity;

/**
 * What kind of thing it is. A sensitive one says too much about its owner, or is worth stealing:
 * when it was found, the public only sees the category, the place and the date.
 */
public enum ItemCategory {
    ID_CARD("ID card", true, "What is the full name and number on the card?"),
    WALLET("Wallet", true, "What is inside it?"),
    PHONE("Phone", true, "What picture is on the lock screen?"),
    LAPTOP("Laptop", true, "What is on the lid, or what name appears at the login?"),
    HEADPHONES("Headphones", false, "Are there any marks, or what is in the case?"),
    KEYS("Keys", false, "How many keys are there, and what hangs on the ring?"),
    BOTTLE("Bottle", false, "Are there any dents, stickers or marks?"),
    BOOK("Book", false, "What is written or left inside it?"),
    BAG("Bag", false, "What is inside it?"),
    CLOTHING("Clothing", false, "What size is it, and what is in the pockets?"),
    OTHER("Something else", false, "What would only the owner know about it?");

    private final String label;
    private final boolean sensitive;
    private final String question;

    ItemCategory(String label, boolean sensitive, String question) {
        this.label = label;
        this.sensitive = sensitive;
        this.question = question;
    }

    public String label() { return label; }
    public boolean sensitive() { return sensitive; }
    public String question() { return question; }
}
