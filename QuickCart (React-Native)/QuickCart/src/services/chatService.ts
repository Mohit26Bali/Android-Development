import { API_BASE_URL, readError, SessionExpiredError } from "./api";
import { getToken } from "./tokenService";

// Cards drawn under the assistant's text. They come from the database.
export type ChatProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  stockQuantity: number;
  imageUrl?: string | null;
};

export type ChatOrder = {
  orderId: number;
  date: string;
  status: string;
  total: number;
  itemCount: number;
};

export type ChatAnswer = {
  reply: string;
  products: ChatProduct[];
  orders: ChatOrder[];
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

// Sends the customer's question (and the last few turns, so the assistant
// remembers the conversation) to our backend. The AI key stays on the backend.
export async function sendChatMessage(
  message: string,
  history: ChatTurn[],
): Promise<ChatAnswer> {
  const token = await getToken();

  if (!token) {
    throw new SessionExpiredError("Please log in again");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, history: history.slice(-8) }),
    });
  } catch {
    throw new Error(
      "Cannot reach the QuickCart server. Is the backend running?",
    );
  }

  if (response.status === 401) {
    throw new SessionExpiredError("Please log in again");
  }

  if (!response.ok) {
    throw new Error(
      await readError(response, "The assistant is not available."),
    );
  }

  const body = (await response.json()) as Partial<ChatAnswer>;
  return {
    reply: body.reply ?? "",
    products: body.products ?? [],
    orders: body.orders ?? [],
  };
}
