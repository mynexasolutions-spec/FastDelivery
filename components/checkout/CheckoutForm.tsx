"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { normalizePhone } from "@/lib/phone";
import { Logo } from "@/components/Logo";
import {
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  MapPin,
  ShieldCheck,
  CreditCard,
  Banknote,
  Loader2,
  Clock,
  ChevronLeft
} from "lucide-react";

declare global {
  interface Window {
    Razorpay: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CheckoutForm: React.FC = () => {
  const cart = useCart();
  const { user, refreshUser } = useAuth();

  // Delivery & Contact Fields
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pincode, setPincode] = useState("276121");
  const [deliveryNotes, setDeliveryNotes] = useState("");

  useEffect(() => {
    if (user?.phone && !customerPhone) {
      setCustomerPhone(user.phone);
    }
  }, [user?.phone, customerPhone]);

  // Payment Method: "cod" | "online"
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("online");

  // Submission States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<any | null>(null);

  // Order Totals Math (Pure product price only)
  const subtotal = cart.cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const deliveryFee = 0;
  const totalAmount = subtotal;

  const handleOnlinePaymentClick = () => {
    setPaymentMethod("online");
    setErrorMessage(null);
  };

  const handleCodClick = () => {
    setPaymentMethod("cod");
    setErrorMessage(null);
  };

  const submitOrder = async (paymentMethodLabel: string, normalizedPhone: string) => {
    const orderPayload = {
      customer_name: customerName.trim(),
      customer_email: `${normalizedPhone}@fastdelivery.in`,
      customer_phone: normalizedPhone,
      delivery_address: deliveryAddress.trim(),
      landmark: landmark.trim() || null,
      pincode: pincode.trim() || "276121",
      notes: deliveryNotes.trim() || null,
      items: cart.cartItems,
      payment_method: paymentMethodLabel,
    };

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderPayload),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      const createdOrder = data.order || {
        id: `FD-${Math.floor(10000 + Math.random() * 90000)}`,
        date: "Today",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        status: "Order Placed",
        payment_method: paymentMethodLabel,
        items: cart.cartItems.map((i) => ({
          id: i.product.id,
          name: i.product.name,
          weight: i.product.weight,
          price: i.product.price,
          quantity: i.quantity,
          image: i.product.image,
        })),
        totalAmount,
        deliveryAddress: deliveryAddress.trim(),
      };

      cart.orderSuccess();
      await refreshUser();
      setPlacedOrder(createdOrder);
    } else {
      setErrorMessage(data.message || "Failed to place order. Please try again.");
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (cart.cartItems.length === 0) {
      setErrorMessage("Your shopping cart is empty. Please add items to proceed.");
      return;
    }

    if (!customerName.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    const { valid: isPhoneValid, normalized: normalizedPhone } = normalizePhone(customerPhone);
    if (!isPhoneValid) {
      setErrorMessage("Please enter a valid 10-digit mobile number for delivery coordination.");
      return;
    }

    if (!deliveryAddress.trim()) {
      setErrorMessage("Please enter your complete delivery address in Bilariyaganj.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (paymentMethod === "cod") {
        await submitOrder("Cash on Delivery", normalizedPhone);
        return;
      }

      const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      if (!razorpayKeyId) {
        setErrorMessage("Razorpay public key is missing. Please contact support.");
        setIsSubmitting(false);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setErrorMessage("Failed to load Razorpay checkout. Please check your internet connection.");
        setIsSubmitting(false);
        return;
      }

      const amountInPaise = Math.round(totalAmount * 100);
      const createRes = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: "INR",
          receipt: `fd_${Date.now()}`,
        }),
      });

      const createData = await createRes.json();
      if (!createRes.ok || !createData.order_id) {
        setErrorMessage(createData.message || "Could not initiate Razorpay order. Please try again.");
        setIsSubmitting(false);
        return;
      }

      const options = {
        key: razorpayKeyId,
        amount: createData.amount,
        currency: createData.currency,
        name: "Fast Delivery Bilariyaganj",
        description: `Order for ${cart.cartCount} item(s)`,
        order_id: createData.order_id,
        prefill: {
          name: customerName.trim(),
          email: `${normalizedPhone}@fastdelivery.in`,
          contact: normalizedPhone,
        },
        theme: {
          color: "#dc2626",
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            setIsSubmitting(true);
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              setErrorMessage(verifyData.message || "Payment verification failed. Your order was not placed.");
              return;
            }

            await submitOrder("Online Payment (Razorpay)", normalizedPhone);
          } catch {
            setErrorMessage("Error verifying payment. Please contact support if amount was deducted.");
          } finally {
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
            setErrorMessage("Payment was cancelled. You can try again or choose Cash on Delivery.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (response: any) => {
        setIsSubmitting(false);
        setErrorMessage(
          response?.error?.description || "Payment failed. Please try again or use another method."
        );
      });
      rzp.open();
    } catch {
      setErrorMessage("Network error: Could not process checkout. Please try again.");
      setIsSubmitting(false);
    } finally {
      if (paymentMethod === "cod") {
        setIsSubmitting(false);
      }
    }
  };

  // SUCCESS SCREEN
  if (placedOrder) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 sm:p-8 font-sans">
        <div className="bg-white max-w-lg w-full rounded-3xl border border-gray-200 shadow-xl p-8 sm:p-10 text-center space-y-6 animate-fadeIn">
          <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Order Confirmed &bull; Bilariyaganj Express
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
              Thank You for Your Order!
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 font-normal">
              Order <strong className="text-gray-900 font-bold">#{placedOrder.order_number || placedOrder.id}</strong> has been received and sent to Bilariyaganj Mandi for packing.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 text-left space-y-2 text-xs">
            <div className="flex justify-between font-semibold text-gray-700">
              <span>Delivery Time:</span>
              <span className="text-brand-red font-bold">15–30 Minutes</span>
            </div>
            <div className="flex justify-between font-semibold text-gray-700">
              <span>Payment Mode:</span>
              <span className="text-gray-900">
                {placedOrder.payment_method ||
                  (paymentMethod === "online"
                    ? "Online Payment (Razorpay)"
                    : "Cash on Delivery (Pay at Doorstep)")}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-gray-700">
              <span>Total Payable:</span>
              <span className="text-sm font-extrabold text-gray-950">₹{placedOrder.total_amount || totalAmount}</span>
            </div>
            <div className="pt-2 border-t border-gray-200 text-gray-500">
              <span>Delivering to: </span>
              <strong className="text-gray-800">{placedOrder.delivery_address || deliveryAddress}</strong>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <Link
              href="/dashboard"
              className="w-full inline-flex items-center justify-center gap-2 bg-brand-red hover:bg-brand-red-hover active:scale-98 text-white font-bold text-sm sm:text-base py-3.5 px-6 rounded-2xl shadow-sm transition-all cursor-pointer"
            >
              <span>Track Order in My Orders</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/category"
              className="w-full inline-flex items-center justify-center text-xs font-semibold text-gray-500 hover:text-gray-800 py-2 transition-colors cursor-pointer"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // LOADING / HYDRATING CART STATE FROM STORAGE
  if (!cart.isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
          <p className="text-xs font-semibold text-gray-500">Loading your cart...</p>
        </div>
      </div>
    );
  }

  // EMPTY CART SCREEN
  if (cart.cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 sm:p-8 font-sans">
        <div className="bg-white max-w-md w-full rounded-3xl border border-gray-200 shadow-sm p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 rounded-3xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-bold text-gray-950">Your Cart is Empty</h2>
            <p className="text-xs sm:text-sm text-gray-500 font-normal">
              You haven&apos;t added any grocery items to your cart yet. Explore our fresh mandi catalog!
            </p>
          </div>
          <Link
            href="/category"
            className="inline-flex items-center gap-2 bg-[#fdd602] hover:bg-yellow-400 text-gray-950 text-xs sm:text-sm font-bold px-6 py-3.5 rounded-2xl shadow-xs transition-all cursor-pointer"
          >
            <span>Explore Bilariyaganj Store</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/70 font-sans text-gray-900 select-none pb-16">

      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 px-4 sm:px-8 py-4 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="hover:opacity-90 transition-opacity">
              <Logo variant="dark" size="sm" />
            </Link>
            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-gray-200 text-xs text-gray-500 font-medium">
              <span>Secure Checkout</span>
              <span className="text-gray-300">&bull;</span>
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>15–30 Min Doorstep Delivery</span>
              </span>
            </div>
          </div>

          <Link
            href="/category"
            className="text-xs sm:text-sm text-gray-600 hover:text-gray-900 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </header>

      {/* Main Checkout Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">

        {/* Page Title */}
        <div className="mb-6 space-y-1 text-left">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950">
            Checkout & Order Confirmation
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-normal">
            Enter your Bilariyaganj delivery address and confirm payment method
          </p>
        </div>

        {/* Alerts */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-brand-red font-semibold flex items-start gap-2.5 animate-fadeIn">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN: Customer & Delivery Details Form (8 Cols) */}
          <div className="lg:col-span-7 space-y-6 text-left">

            <form onSubmit={handlePlaceOrder} id="checkout-form" className="space-y-6">

              {/* Card 1: Delivery Address */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs space-y-5">
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                  <div className="w-8 h-8 rounded-xl bg-red-50 text-brand-red flex items-center justify-center">
                    <MapPin className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-gray-950">
                      1. Delivery Address & Contact
                    </h2>
                    <p className="text-xs text-gray-500 font-normal">
                      Where should our delivery boy bring your order?
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-700">
                      Full Name <span className="text-brand-red">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Rahul Gupta"
                      className="w-full bg-gray-50 text-gray-900 text-sm rounded-xl px-4 py-3 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fdd602] font-medium"
                    />
                  </div>

                  {/* Mobile Number */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-700">
                      Mobile Number (For Rider Call) <span className="text-brand-red">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full bg-gray-50 text-gray-900 text-sm rounded-xl px-4 py-3 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fdd602] font-medium"
                    />
                  </div>
                </div>

                {/* Complete Address */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700">
                    House / Shop / Street / Mohalla Address <span className="text-brand-red">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="e.g. Ward 04, Main Chowk, Bilariyaganj"
                    className="w-full bg-gray-50 text-gray-900 text-sm rounded-xl px-4 py-3 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fdd602] font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Landmark */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-700">
                      Specific Landmark (Crucial for Rider)
                    </label>
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="e.g. Opposite Bilal Masjid / State Bank"
                      className="w-full bg-gray-50 text-gray-900 text-sm rounded-xl px-4 py-3 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fdd602] font-medium"
                    />
                  </div>

                  {/* Pincode */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-700">
                      Pincode
                    </label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="276121"
                      className="w-full bg-gray-50 text-gray-900 text-sm rounded-xl px-4 py-3 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fdd602] font-medium"
                    />
                  </div>
                </div>

                {/* Optional Instructions */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700">
                    Special Delivery Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="e.g. Call upon reaching chowk, do not ring bell"
                    className="w-full bg-gray-50 text-gray-900 text-sm rounded-xl px-4 py-3 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fdd602] font-medium"
                  />
                </div>
              </div>

              {/* Card 2: Payment Method Selection (2 Buttons) */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs space-y-5">
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                    <Banknote className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-gray-950">
                      2. Choose Payment Method
                    </h2>
                    <p className="text-xs text-gray-500 font-normal">
                      Select Cash on Delivery or Online Payment
                    </p>
                  </div>
                </div>

                {/* 2 Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">

                  {/* BUTTON 1: ONLINE PAYMENT (RECOMMENDED) */}
                  <button
                    type="button"
                    onClick={handleOnlinePaymentClick}
                    className={`group p-5 rounded-2xl border-2 text-left transition-all cursor-pointer relative flex flex-col gap-3.5 ${paymentMethod === "online"
                      ? "border-brand-red bg-gradient-to-br from-red-50/60 via-white to-yellow-50/50 ring-2 ring-red-100 shadow-sm"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60"
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${paymentMethod === "online"
                          ? "bg-brand-red text-white shadow-xs"
                          : "bg-red-50 text-brand-red"
                          }`}>
                          <CreditCard className="w-5 h-5 stroke-[2.2]" />
                        </div>
                        <span className="text-[11px] font-extrabold text-gray-950 bg-[#fdd602] px-2.5 py-0.5 rounded-full shadow-2xs">
                          Recommended
                        </span>
                      </div>

                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${paymentMethod === "online"
                        ? "border-brand-red bg-brand-red"
                        : "border-gray-300 bg-white"
                        }`}>
                        {paymentMethod === "online" && (
                          <div className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-sm font-extrabold text-gray-950">
                        Online Payment
                      </h4>
                      <p className="text-xs text-gray-600 leading-relaxed font-normal">
                        Instant checkout via UPI, GPay, PhonePe, Cards &amp; NetBanking.
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {["UPI", "Cards", "NetBanking"].map((label) => (
                          <span
                            key={label}
                            className="text-[10px] font-bold text-gray-700 bg-gray-100/90 border border-gray-200/80 px-2 py-0.5 rounded-md"
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-auto flex items-center gap-1.5 text-xs font-bold text-emerald-700 pt-2.5 border-t border-gray-100">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>100% Secured by Razorpay</span>
                    </div>
                  </button>

                  {/* BUTTON 2: CASH ON DELIVERY */}
                  <button
                    type="button"
                    onClick={handleCodClick}
                    className={`group p-5 rounded-2xl border-2 text-left transition-all cursor-pointer relative flex flex-col gap-3.5 ${paymentMethod === "cod"
                      ? "border-brand-red bg-gradient-to-br from-red-50/60 via-white to-yellow-50/50 ring-2 ring-red-100 shadow-sm"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60"
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${paymentMethod === "cod"
                          ? "bg-brand-red text-white shadow-xs"
                          : "bg-emerald-50 text-emerald-700"
                          }`}>
                          <Banknote className="w-5 h-5 stroke-[2.2]" />
                        </div>
                        <span className="text-[11px] font-semibold text-gray-700 bg-gray-100 border border-gray-200 px-2.5 py-0.5 rounded-full">
                          Pay at Doorstep
                        </span>
                      </div>

                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${paymentMethod === "cod"
                        ? "border-brand-red bg-brand-red"
                        : "border-gray-300 bg-white"
                        }`}>
                        {paymentMethod === "cod" && (
                          <div className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-sm font-extrabold text-gray-950">
                        Cash on Delivery (COD)
                      </h4>
                      <p className="text-xs text-gray-600 leading-relaxed font-normal">
                        Pay with cash or UPI QR scan at your doorstep upon delivery.
                      </p>
                    </div>

                    <div className="mt-auto flex items-center gap-1.5 text-xs font-bold text-emerald-700 pt-2.5 border-t border-gray-100">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Instant 15–30 Min Dispatch</span>
                    </div>
                  </button>

                </div>

              </div>

            </form>

          </div>

          {/* RIGHT COLUMN: Order Summary & Item List (5 Cols) */}
          <div className="lg:col-span-5 space-y-6 text-left">
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-gray-200 shadow-xs space-y-5 sticky top-24">

              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-brand-red" />
                  <h3 className="text-base font-bold text-gray-950">
                    Order Summary ({cart.cartCount} items)
                  </h3>
                </div>
              </div>

              {/* Items List */}
              <div className="max-h-72 overflow-y-auto pr-1 space-y-3 no-scrollbar divide-y divide-gray-100">
                {cart.cartItems.map((item) => (
                  <div key={item.product.id} className="pt-3 first:pt-0 flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-50 border border-gray-200 shrink-0">
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-gray-900 truncate">
                        {item.product.name}
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        {item.product.weight} &bull; Qty: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold text-gray-950">
                        ₹{item.product.price * item.quantity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="pt-3 border-t border-gray-100 space-y-2 text-xs">
                <div className="flex justify-between items-center text-sm font-extrabold text-gray-950">
                  <span>Product Price</span>
                  <span className="text-xl text-brand-red font-black">₹{totalAmount}</span>
                </div>
              </div>

              {/* Submit CTA Button */}
              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="w-full bg-brand-red hover:bg-brand-red-hover active:scale-98 text-white font-bold text-base py-4 px-6 rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Placing Your Order...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {paymentMethod === "online"
                        ? `Pay Now • ₹${totalAmount}`
                        : `Confirm & Place Order • ₹${totalAmount}`}
                    </span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500 font-medium">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Estimated Doorstep Delivery: 15–30 Minutes</span>
              </div>

            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
