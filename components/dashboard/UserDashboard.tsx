"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import {
  ShoppingBag,
  Phone,
  LogOut,
  RefreshCw,
  Loader2,
  MapPin,
  Clock,
  CheckCircle2,
  Truck,
  PackageCheck,
  XCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

interface OrderItem {
  id: string;
  name: string;
  weight: string;
  price: number;
  quantity: number;
  image: string;
}

interface UserOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  landmark?: string;
  pincode?: string;
  items: OrderItem[];
  total_amount: number;
  payment_method: string;
  status: "Order Placed" | "Packed at Mandi" | "Out for Delivery" | "Delivered" | "Cancelled";
  delivery_time?: string | null;
  created_at: string;
}

const PROGRESS_STEPS: Array<UserOrder["status"]> = [
  "Order Placed",
  "Packed at Mandi",
  "Out for Delivery",
  "Delivered",
];

const ORDERS_PER_PAGE = 4;

export const UserDashboard: React.FC = () => {
  const { user, logout, refreshUser } = useAuth();
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchMyOrders = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await fetch("/api/orders", { cache: "no-store" });
      const data = await res.json();

      if (res.ok && data.success) {
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      } else {
        setErrorMsg(data.message || "Could not load your orders.");
      }
    } catch {
      setErrorMsg("Network error loading your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    fetchMyOrders();
  }, [refreshUser, fetchMyOrders]);

  const totalPages = Math.ceil(orders.length / ORDERS_PER_PAGE);
  const startIndex = (currentPage - 1) * ORDERS_PER_PAGE;
  const endIndex = Math.min(startIndex + ORDERS_PER_PAGE, orders.length);
  const paginatedOrders = orders.slice(startIndex, endIndex);

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const activeCount = orders.filter(
    (o) => o.status !== "Delivered" && o.status !== "Cancelled"
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "Delivered").length;

  const getStatusBadge = (status: UserOrder["status"]) => {
    switch (status) {
      case "Order Placed":
        return "bg-amber-50 text-amber-800 border-amber-200";
      case "Packed at Mandi":
        return "bg-blue-50 text-blue-800 border-blue-200";
      case "Out for Delivery":
        return "bg-purple-50 text-purple-800 border-purple-200";
      case "Delivered":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "Cancelled":
        return "bg-red-50 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/70 font-sans text-gray-900 pb-16">
      {/* Top Header */}
      <header className="bg-[#0c0d10] text-white border-b border-gray-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-20 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link href="/" className="cursor-pointer shrink-0">
              <Logo variant="light" size="sm" />
            </Link>
            <Link
              href="/category"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-gray-300 hover:text-[#fdd602] transition-colors pl-3 border-l border-gray-800 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Continue Shopping</span>
            </Link>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {user?.phone && (
              <div className="flex items-center gap-1 sm:gap-1.5 bg-zinc-900 border border-zinc-700/80 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold text-white">
                <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#fdd602] shrink-0" />
                <span className="whitespace-nowrap">+91 {user.phone}</span>
              </div>
            )}

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-gray-200 hover:text-white px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer"
              title="Switch Mobile Number"
              aria-label="Switch Mobile Number"
            >
              <LogOut className="w-3.5 h-3.5 text-brand-red shrink-0" />
              <span className="hidden sm:inline">Switch Number</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Sub-Bar */}
        <div className="sm:hidden bg-zinc-950/90 border-t border-gray-800/80 px-3 py-2 flex items-center justify-between text-xs">
          <Link
            href="/category"
            className="inline-flex items-center gap-1 font-semibold text-gray-300 hover:text-[#fdd602] transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back to Shop</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="text-red-400 hover:text-red-300 font-semibold cursor-pointer"
          >
            Switch Number
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-8 space-y-4 sm:space-y-6 text-left">
        {/* Single Tab Bar: Orders Only */}
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-brand-red text-white text-xs sm:text-sm font-bold shadow-xs">
              <ShoppingBag className="w-4 h-4" />
              <span>My Orders ({orders.length})</span>
            </div>
            <p className="text-[11px] sm:text-xs text-gray-500">
              Showing orders for <strong className="text-gray-800">+91 {user?.phone || "..."}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={fetchMyOrders}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-brand-red" : ""}`} />
              <span>Refresh</span>
            </button>

            <Link
              href="/category"
              className="inline-flex items-center justify-center gap-1.5 bg-[#fdd602] hover:bg-yellow-400 text-gray-950 px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-bold transition-colors"
            >
              <span>Shop Items</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Quick Order Counters */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="bg-white p-3 sm:p-4 rounded-2xl border border-gray-200/90 shadow-xs">
            <p className="text-[10px] sm:text-[11px] font-semibold text-gray-500 uppercase tracking-wider truncate">
              Total Orders
            </p>
            <p className="text-xl sm:text-2xl font-black text-gray-950 mt-1">{orders.length}</p>
          </div>
          <div className="bg-white p-3 sm:p-4 rounded-2xl border border-amber-200/80 bg-amber-50/20 shadow-xs">
            <p className="text-[10px] sm:text-[11px] font-semibold text-amber-700 uppercase tracking-wider truncate">
              Active
            </p>
            <p className="text-xl sm:text-2xl font-black text-amber-700 mt-1">{activeCount}</p>
          </div>
          <div className="bg-white p-3 sm:p-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/20 shadow-xs">
            <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-700 uppercase tracking-wider truncate">
              Delivered
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">{deliveredCount}</p>
          </div>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-brand-red font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Orders List */}
        {loading ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-brand-red animate-spin mx-auto" />
            <p className="text-sm font-bold text-gray-700">Loading your orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-10 sm:p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-extrabold text-gray-950">No Orders Yet</h2>
              <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                No orders found for mobile number <strong>+91 {user?.phone}</strong>. Place an order with this number to track it here.
              </p>
            </div>
            <Link
              href="/category"
              className="inline-flex items-center gap-2 bg-brand-red hover:bg-brand-red-hover text-white text-sm font-bold px-6 py-3 rounded-2xl shadow-xs transition-all"
            >
              <span>Start Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedOrders.map((order) => {
              const currentStepIndex = PROGRESS_STEPS.indexOf(order.status);
              const isCancelled = order.status === "Cancelled";

              return (
                <div
                  key={order.id || order.order_number}
                  className="bg-white rounded-3xl border border-gray-200/90 shadow-xs overflow-hidden"
                >
                  {/* Order Card Header */}
                  <div className="p-3.5 sm:p-5 bg-gray-50/70 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                      <span className="text-sm sm:text-base font-black text-gray-950">
                        #{order.order_number || order.id}
                      </span>
                      <span
                        className={`text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border ${getStatusBadge(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                      <span className="text-[11px] sm:text-xs text-gray-500 font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {new Date(order.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                          {order.delivery_time ? `, ${order.delivery_time}` : ""}
                        </span>
                      </span>
                      {order.delivery_time && (
                        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full">
                          <Truck className="w-3.5 h-3.5 shrink-0" />
                          <span>Delivery Time: {order.delivery_time}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end border-t sm:border-t-0 border-gray-200/70 pt-2 sm:pt-0">
                      <span className="text-xs text-gray-500 mr-1.5">Total:</span>
                      <span className="text-base sm:text-lg font-black text-brand-red">
                        ₹{order.total_amount}
                      </span>
                    </div>
                  </div>

                  {/* Live Tracking Progress Bar */}
                  <div className="px-3.5 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-gray-100">
                    {isCancelled ? (
                      <div className="flex items-center gap-2 text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5 rounded-xl">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>This order was cancelled.</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-2">
                        {PROGRESS_STEPS.map((step, idx) => {
                          const isCompleted = currentStepIndex >= idx;
                          const isCurrent = currentStepIndex === idx;
                          return (
                            <div key={step} className="space-y-1.5">
                              <div
                                className={`h-2 rounded-full transition-all ${
                                  isCompleted ? "bg-emerald-500" : "bg-gray-200"
                                } ${isCurrent ? "ring-2 ring-emerald-200" : ""}`}
                              />
                              <p
                                className={`text-[11px] sm:text-xs font-bold leading-tight ${
                                  isCompleted ? "text-gray-900" : "text-gray-400"
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Items & Delivery Details */}
                  <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* Items List */}
                    <div className="md:col-span-7 space-y-2">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <PackageCheck className="w-3.5 h-3.5 text-brand-red" />
                        <span>Items ({order.items?.length || 0})</span>
                      </p>
                      <div className="space-y-2">
                        {Array.isArray(order.items) &&
                          order.items.map((item, idx) => (
                            <div
                              key={item.id || idx}
                              className="p-2.5 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-white shrink-0 border border-gray-200">
                                  <Image
                                    src={item.image || "/placeholder.png"}
                                    alt={item.name}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-gray-900 truncate">{item.name}</p>
                                  <p className="text-[11px] text-gray-500">
                                    {item.weight} &bull; Qty: {item.quantity}
                                  </p>
                                </div>
                              </div>
                              <span className="font-extrabold text-gray-950 shrink-0">
                                ₹{item.price * item.quantity}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Delivery Address & Payment */}
                    <div className="md:col-span-5 bg-gray-50/70 rounded-2xl p-3.5 border border-gray-100 space-y-2.5 text-xs">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                          Receiver
                        </p>
                        <p className="font-bold text-gray-900 mt-0.5">{order.customer_name}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                          Delivery Address
                        </p>
                        <p className="text-gray-700 font-medium mt-0.5 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-red shrink-0 mt-0.5" />
                          <span>
                            {order.delivery_address}
                            {order.landmark ? ` (Near ${order.landmark})` : ""}
                            {order.pincode ? ` - ${order.pincode}` : ""}
                          </span>
                        </p>
                      </div>
                      {order.delivery_time && (
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                            Delivery Time
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 font-bold text-xs text-emerald-700">
                            <Clock className="w-3.5 h-3.5 text-brand-red shrink-0" />
                            <span>{order.delivery_time}</span>
                          </p>
                        </div>
                      )}
                      <div className="pt-1 flex items-center justify-between border-t border-gray-200/70">
                        <span className="text-gray-500 font-medium flex items-center gap-1">
                          {order.status === "Delivered" ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Truck className="w-3.5 h-3.5 text-brand-red" />
                          )}
                          <span>{order.payment_method || "Cash on Delivery"}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="bg-white p-4 rounded-3xl border border-gray-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <p className="text-gray-500 font-medium">
                  Showing <span className="font-bold text-gray-900">{startIndex + 1}</span> to{" "}
                  <span className="font-bold text-gray-900">{endIndex}</span> of{" "}
                  <span className="font-bold text-gray-900">{orders.length}</span> orders
                </p>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-gray-700 flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>

                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => setCurrentPage(pg)}
                      className={`w-8 h-8 rounded-xl font-bold cursor-pointer ${
                        currentPage === pg
                          ? "bg-brand-red text-white shadow-xs"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {pg}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-gray-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
