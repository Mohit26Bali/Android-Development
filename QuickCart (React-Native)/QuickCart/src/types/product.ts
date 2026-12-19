export type Product = {
  id: number;
  name: string;
  price: number;
  category: string;
  description: string;
  features: string[];
  stockQuantity: number;
  imageUrl?: string;
};

// The values an admin types into the product form
export type ProductInput = {
  name: string;
  price: number;
  category: string;
  description: string;
  features: string[];
  stockQuantity: number;
  imageUrl: string; // "" means no picture
};
