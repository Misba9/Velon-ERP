/** Shared server-side Razorpay key resolution (matches existing billing routes). */

export function getRazorpayKeyId(): string | null {
  return (
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ??
    process.env.NEXT_PUBLIC_RAZORPAY_KEY ??
    process.env.RAZORPAY_KEY_ID ??
    null
  );
}

export function getRazorpayKeySecret(): string | null {
  return process.env.RAZORPAY_KEY_SECRET ?? process.env.RAZORPAY_SECRET ?? null;
}

export function getRazorpayPublicKeyId(): string | null {
  return (
    process.env.NEXT_PUBLIC_RAZORPAY_KEY ??
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ??
    getRazorpayKeyId()
  );
}
