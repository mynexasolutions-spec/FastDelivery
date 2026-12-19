import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { success: false, message: "Razorpay credentials are not configured on the server." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const amount = Number(body?.amount);
    const currency = typeof body?.currency === "string" && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : "INR";
    const receipt = typeof body?.receipt === "string" && body.receipt.trim()
      ? body.receipt.trim()
      : `rcpt_${Date.now()}`;

    if (!Number.isFinite(amount) || amount < 100) {
      return NextResponse.json(
        { success: false, message: "Amount must be at least 100 paise (₹1)." },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: Math.round(amount),
      currency,
      receipt,
    });

    return NextResponse.json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err: any) {
    const statusCode = err?.statusCode;
    if (statusCode === 401) {
      return NextResponse.json(
        { success: false, message: "Razorpay authentication failed. Please check API credentials." },
        { status: 401 }
      );
    }

    console.error("Razorpay create-order error:", err);
    return NextResponse.json(
      {
        success: false,
        message: err?.error?.description || err?.message || "Failed to create Razorpay order.",
      },
      { status: 500 }
    );
  }
}
