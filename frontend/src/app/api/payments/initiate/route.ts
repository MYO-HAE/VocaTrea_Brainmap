/**
 * Initiate Payment
 * 
 * Creates payment order and redirects to Toss Payments checkout
 */

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const orderId = searchParams.get('orderId');
  const amount = searchParams.get('amount');
  const orderName = searchParams.get('orderName');
  const customerName = searchParams.get('customerName');

  if (!orderId || !amount || !orderName) {
    return NextResponse.redirect(new URL('/subscription?error=missing_params', request.url));
  }

  // In production, this would load Toss Payments SDK and initiate payment
  // For now, we'll create a simple redirect page that shows payment instructions
  // or integrate with Toss Payments widget

  // Toss Payments integration would look like:
  /*
  const tossPayments = TossPayments(process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY);
  await tossPayments.requestPayment('카드', {
    amount: parseInt(amount),
    orderId,
    orderName: decodeURIComponent(orderName),
    customerName: customerName ? decodeURIComponent(customerName) : undefined,
    successUrl: `${process.env.NEXT_PUBLIC_APP_URL}/payment/success?orderId=${orderId}`,
    failUrl: `${process.env.NEXT_PUBLIC_APP_URL}/payment/fail?orderId=${orderId}`,
  });
  */

  // For MVP, redirect to a payment page that will handle Toss Payments integration
  return NextResponse.redirect(
    new URL(
      `/payment/checkout?orderId=${orderId}&amount=${amount}&orderName=${encodeURIComponent(orderName)}&customerName=${customerName ? encodeURIComponent(customerName) : ''}`,
      request.url
    )
  );
}








