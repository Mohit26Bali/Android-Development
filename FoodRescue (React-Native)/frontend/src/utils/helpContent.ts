// The words of the Help screen. Kept apart from the screen so they can be read and changed in one place.
// General guidance only: it never replaces the food safety rules of the place where people live.

export interface HelpStep {
  title: string;
  text: string;
}

export interface HelpQuestion {
  question: string;
  answer: string;
}

export interface HelpTips {
  title: string;
  tips: string[];
}

export const HOW_IT_WORKS: HelpStep[] = [
  { title: "A donor shares food", text: "They add what it is, how much, where to collect it, until when, and a photo of the real food." },
  { title: "An organisation reserves it", text: "The first organisation to reserve gets it. Everyone else sees it is taken, so nobody travels for nothing." },
  { title: "It is collected", text: "The organisation shows its reference code at pickup. Once the food is handed over it is marked as collected and counts towards our impact." },
];

export const FOOD_SAFETY: HelpTips[] = [
  {
    title: "For donors",
    tips: [
      "Share only food you would eat yourself.",
      "Do not share food past its use-by date, food that has been left out for a long time, or food that has been partly eaten.",
      "Pack it in clean, covered containers. Keep cold food cold and hot food hot until it is collected.",
      "Write every allergen you know about (nuts, milk, eggs, gluten, and so on) in the allergen note.",
      "Choose a pickup time that is realistic. Cooked food should be collected soon after it is made.",
    ],
  },
  {
    title: "For organisations",
    tips: [
      "Look at the food when you collect it. If it smells wrong, feels warm when it should be cold, or the packaging is damaged, leave it.",
      "Ask the donor about allergens if the donation says none were stated.",
      "Carry food covered and keep cold food cold on the way. Store or serve it as soon as you can.",
    ],
  },
];

export const QUESTIONS: HelpQuestion[] = [
  {
    question: "What if my organisation cannot collect after all?",
    answer: "Open My reservations and tap Cancel reservation. The food becomes available to other organisations straight away. Please do this as early as you can.",
  },
  {
    question: "Why does a donation say Expired?",
    answer: "Nobody reserved it before its pickup time ended. Food is not collected after that time, so it cannot be reserved any more.",
  },
  {
    question: "Why does a donation have no photo?",
    answer: "Photos are optional and only the donor can add one. We never show a stock picture instead, so what you see is the real food or nothing at all.",
  },
  {
    question: "Who marks food as collected?",
    answer: "The FoodRescue operator marks a reserved donation as collected once it has been handed over. That is when it is counted in the impact numbers.",
  },
  {
    question: "Two organisations tapped Reserve at the same moment. What happens?",
    answer: "Only one can win. The other is told in plain words that the donation was just reserved, and can choose another donation.",
  },
];

export const HELP_DISCLAIMER = "This is general guidance. Always follow the food safety rules where you live.";
