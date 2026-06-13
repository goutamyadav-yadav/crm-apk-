import RazorpayCheckout from 'react-native-razorpay';

export type RazorpayHandlerResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export class RazorpayPaymentError extends Error {
  constructor(
    message: string,
    readonly code: 'cancelled' | 'failed' | 'unavailable',
  ) {
    super(message);
    this.name = 'RazorpayPaymentError';
  }
}

export async function openRazorpayCheckout(opts: {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<RazorpayHandlerResponse> {
  try {
    const data = await RazorpayCheckout.open({
      description: opts.description,
      currency: opts.currency,
      key: opts.keyId,
      amount: opts.amountPaise,
      order_id: opts.orderId,
      name: opts.name,
      prefill: {
        email: opts.prefill?.email ?? '',
        contact: opts.prefill?.contact ?? '',
        name: opts.prefill?.name ?? '',
      },
      theme: { color: '#2d9d8c' },
    });
    return {
      razorpay_order_id: data.razorpay_order_id ?? opts.orderId,
      razorpay_payment_id: data.razorpay_payment_id,
      razorpay_signature: data.razorpay_signature,
    };
  } catch (e: unknown) {
    const err = e as { code?: string | number; description?: string; message?: string };
    const code = err?.code;
    if (code === 0 || code === '0' || String(err?.description).includes('cancelled')) {
      throw new RazorpayPaymentError('Payment cancelled.', 'cancelled');
    }
    throw new RazorpayPaymentError(
      err?.description ?? err?.message ?? 'Payment could not be completed.',
      'failed',
    );
  }
}
