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
