import { PRODUCTS } from "@/lib/products";
import type { Product } from "../domain/product";

export async function listProducts(): Promise<Product[]> {
  return PRODUCTS;
}