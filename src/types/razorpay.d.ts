export {};

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      /** Subscription checkout */
      subscription_id?: string;
      /** One-time order checkout (paise for INR) */
      amount?: number;
      currency?: string;
      order_id?: string;
      name?: string;
      description?: string;
      theme?: { color?: string };
      handler: (response: {
        razorpay_payment_id: string;
        razorpay_signature: string;
        razorpay_order_id?: string;
        razorpay_subscription_id?: string;
      }) => void;
      modal?: { ondismiss?: () => void };
    }) => { open: () => void };
  }
}
