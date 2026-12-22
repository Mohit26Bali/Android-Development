// Pictures now come from the backend (the product's imageUrl). This file is only
// a safety net: a product that has no picture of its own gets a photo for its
// category, so the card does not look empty.
// Photos are from Pexels (https://www.pexels.com), free to use.
const SIZE = "?auto=compress&cs=tinysrgb&h=350";

function pexels(id: number): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg${SIZE}`;
}

const BY_CATEGORY: Record<string, string> = {
  Smartphones: pexels(47261),
  "Laptops & PCs": pexels(1128207),
  "Home & Living": pexels(7296478),
  Smartphone: pexels(47261),
  PCs: pexels(1128207),
  "Home Appliances": pexels(32079707),
  Electronics: pexels(19374140),
  "Home Decor": pexels(7296478),
  "Home & Garden": pexels(9032130),
  General: pexels(14541063),
  Power: pexels(4072683),
  Accessories: pexels(7151696),
  Audio: pexels(7241360),
  Video: pexels(6937870),
  Wearables: pexels(39853428),
};

// A picture for the category, or undefined when there is none
export function imageForCategory(category: string): string | undefined {
  return BY_CATEGORY[category];
}
