import type { Product, ProductInput } from "../types/product";
import { API_BASE_URL, readError, SessionExpiredError } from "./api";
import { imageForCategory } from "./productImages";
import { getToken } from "./tokenService";

const TIMEOUT_MS = 10000;

// What the backend sends for one product
type ProductJson = {
  id: number;
  name: string;
  price: number;
  category?: string;
  description?: string;
  features?: string[];
  stockQuantity?: number;
  imageUrl?: string | null;
};

// Sends one request to /api/products... with the JWT. Everyone logged in can
// read products; only an admin can create, change or delete them.
async function productRequest(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  body?: object,
): Promise<unknown> {
  const token = await getToken();
  if (!token) {
    throw new SessionExpiredError("Please log in again");
  }

  // Give up after a while instead of waiting forever
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/products${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });
  } catch {
    throw new Error(
      "Cannot reach the QuickCart server. Is the backend running?",
    );
  } finally {
    clearTimeout(timer);
  }

  // The token is missing, wrong or has expired
  if (response.status === 401) {
    throw new SessionExpiredError(
      "Your session has ended. Please log in again",
    );
  }
  if (response.status === 403) {
    throw new Error("Only an admin can change products.");
  }
  if (!response.ok) {
    throw new Error(
      await readError(
        response,
        `Product request failed (HTTP ${response.status})`,
      ),
    );
  }

  // A delete answers 204: there is no body to read
  if (response.status === 204) {
    return undefined;
  }

  return response.json();
}

// Turns what the backend sent into the Product shape the screens use
function toProduct(item: ProductJson): Product {
  const category = String(item.category ?? "");

  return {
    id: Number(item.id),
    name: String(item.name),
    price: Number(item.price),
    category,
    description: String(item.description ?? ""),
    features: Array.isArray(item.features) ? item.features.map(String) : [],
    stockQuantity: Number(item.stockQuantity ?? 0),
    // The picture comes from the backend. If a product has none, use one for its category
    imageUrl: item.imageUrl ? item.imageUrl : imageForCategory(category),
  };
}

// What the backend wants when a product is created or changed
function toBody(input: ProductInput) {
  return {
    name: input.name.trim(),
    price: input.price,
    category: input.category.trim(),
    description: input.description.trim(),
    features: input.features,
    stockQuantity: input.stockQuantity,
    // "" means "no picture": on a change it removes the old one
    imageUrl: input.imageUrl.trim(),
  };
}

// GET /api/products: the whole catalogue
export async function getProducts(): Promise<Product[]> {
  const data = await productRequest("", "GET");

  if (!Array.isArray(data)) {
    throw new Error("The server sent something unexpected");
  }

  return data.map((item) => toProduct(item as ProductJson));
}

// GET /api/products/{id}
export async function getProduct(id: number): Promise<Product> {
  return toProduct((await productRequest(`/${id}`, "GET")) as ProductJson);
}

// ADMIN: POST /api/products
export async function createProduct(input: ProductInput): Promise<Product> {
  return toProduct(
    (await productRequest("", "POST", toBody(input))) as ProductJson,
  );
}

// ADMIN: PUT /api/products/{id}. Every field is sent, so the form is the truth
export async function updateProduct(
  id: number,
  input: ProductInput,
): Promise<Product> {
  return toProduct(
    (await productRequest(`/${id}`, "PUT", toBody(input))) as ProductJson,
  );
}

// ADMIN: DELETE /api/products/{id}. The backend also takes it out of every cart
export async function deleteProduct(id: number): Promise<void> {
  await productRequest(`/${id}`, "DELETE");
}
