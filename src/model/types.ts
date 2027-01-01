// Define types used across the application

// create order
export interface OrderProduct {
  product_id: number;
  quantity: number;
}

export interface NewOrderPayload {
  items: OrderProduct[];
  shipping: number;
  tax_rate: number;
  user_id: number;
}