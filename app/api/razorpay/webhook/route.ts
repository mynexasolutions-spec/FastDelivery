import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json(
        { success: false, message: "RAZORPAY_WEBHOOK_SECRET is not configured." },
        { status: 500 }
      );
    }

    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json(
        { success: false, message: "Missing x-razorpay-signature header." },
        { status: 400 }
      );
    }

    const rawBody = await req.text();
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(signature, "utf8");

    const isValid =
      expectedBuffer.length === receivedBuffer.length &&
      crypto.timingSafeEqual(expectedBuffer, receivedBuffer);

    if (!isValid) {
      return NextResponse.json(
        { success: false, message: "Invalid webhook signature." },
        { status: 400 }
      );
    }

    const payload = JSON.parse(rawBody);
    const event: string = payload?.event || "";
    const paymentEntity = payload?.payload?.payment?.entity;

    if (event === "payment.captured" && paymentEntity) {
      console.log("Razorpay webhook payment.captured:", {
        payment_id: paymentEntity.id,
        order_id: paymentEntity.order_id,
        amount: paymentEntity.amount,
        method: paymentEntity.method,
      });

      const orderNumber = paymentEntity?.notes?.order_number;
      if (orderNumber) {
        await supabaseAdmin
          .from("orders")
          .update({
            payment_method: "Online Payment (Razorpay)",
            updated_at: new Date().toISOString(),
          })
          .eq("order_number", orderNumber);
      }
    } else if (event === "payment.failed" && paymentEntity) {
      console.warn("Razorpay webhook payment.failed:", {
        payment_id: paymentEntity.id,
        order_id: paymentEntity.order_id,
        reason: paymentEntity.error_description || paymentEntity.error_reason,
      });
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err: any) {
    console.error("Razorpay webhook error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Webhook processing failed." },
      { status: 500 }
    );
  }
}
