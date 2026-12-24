"use client";

import React, { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { formatOrderDateTime } from "@/lib/date";
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  Truck, 
  FolderTree, 
  Package, 
  RefreshCw,
  Loader2,
  Clock,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { AdminTab } from "./AdminSidebar";

interface RecentOrderItem {
  id: string;
  rawId: string;
  customer: string;
  area: string;
  phone: string;
  items: string;
  total: string;
  status: string;
  created_at: string;
}

interface OverviewStats {
  totalSales: number;
  totalOrders: number;
  activeCustomers: number;
  pendingOrders: number;
  activeProducts: number;
}

interface DashboardOverviewProps {
  onNavigateTab: (tab: AdminTab) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ onNavigateTab }) => {
  const [stats, setStats] = useState<OverviewStats>({
    totalSales: 0,
    totalOrders: 0,
    activeCustomers: 0,
    pendingOrders: 0,
    activeProducts: 0,
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch real analytics and recent orders from the database
  const fetchOverviewData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      if (!silent) setErrorMsg(null);
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const data = await res.json();

      if (res.ok && data.success) {
        setStats(data.stats);
        setRecentOrders(data.recentOrders || []);
      } else if (!silent) {
        setErrorMsg(data.message || "Failed to load real store metrics.");
      }
    } catch {
      if (!silent) {
        setErrorMsg("Network error loading dashboard metrics from database.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverviewData(false);

    // Live Supabase Realtime listener + silent 4s auto-sync
    const channel = supabase
      .channel("admin-overview-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          fetchOverviewData(true);
        }
      )
      .subscribe();

    const pollInterval = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        fetchOverviewData(true);
      }
    }, 4000);

    const handleFocusOrVisibility = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        fetchOverviewData(true);
      }
    };

    window.addEventListener("focus", handleFocusOrVisibility);
    document.addEventListener("visibilitychange", handleFocusOrVisibility);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("focus", handleFocusOrVisibility);
      document.removeEventListener("visibilitychange", handleFocusOrVisibility);
      supabase.removeChannel(channel);
    };
  }, [fetchOverviewData]);

  const getStatusBadge = (status: string) => {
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
    <div className="space-y-6 text-left">
      
      {/* Welcome & Real-Time Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-gray-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-brand-red text-xs font-semibold mb-1.5">
            <span>Admin Control Center</span>
            <span className="text-gray-300">&bull;</span>
            <span className="text-emerald-700 font-bold">Live DB Synced</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-950 tracking-tight">
            Store Performance Overview
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-normal">
            Real-time Bilariyaganj operational metrics and recent customer order dispatches
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchOverviewData(false)}
            className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs sm:text-sm font-semibold px-3 py-2.5 rounded-xl transition-all cursor-pointer"
            title="Refresh Real Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-brand-red" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("orders")}
            className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-gray-600" />
            <span>Orders</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("products")}
            className="inline-flex items-center gap-1.5 bg-brand-red hover:bg-brand-red-hover text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Package className="w-4 h-4" />
            <span>Products</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 4 Real Metric Stats Cards (Avg Delivery Time completely removed, all real from DB) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Sales */}
        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Sales
            </span>
            <div className="w-8 h-8 rounded-xl border flex items-center justify-center bg-emerald-50 text-emerald-600 border-emerald-100">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
              {loading ? (
                <div className="h-8 w-24 bg-gray-200 animate-pulse rounded-md" />
              ) : (
                `₹${stats.totalSales.toLocaleString("en-IN")}`
              )}
            </div>
            <div className="flex items-center gap-1.5 pt-1 text-xs text-gray-400 font-normal">
              <span className="font-semibold text-emerald-600">Real Revenue</span>
              <span>&bull;</span>
              <span>Excludes cancelled</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Orders */}
        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Orders
            </span>
            <div className="w-8 h-8 rounded-xl border flex items-center justify-center bg-blue-50 text-blue-600 border-blue-100">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
              {loading ? (
                <div className="h-8 w-16 bg-gray-200 animate-pulse rounded-md" />
              ) : (
                stats.totalOrders
              )}
            </div>
            <div className="flex items-center gap-1.5 pt-1 text-xs text-gray-400 font-normal">
              <span className="font-semibold text-blue-600">Database Orders</span>
              <span>&bull;</span>
              <span>Bilariyaganj</span>
            </div>
          </div>
        </div>

        {/* Card 3: Active Customers */}
        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Active Customers
            </span>
            <div className="w-8 h-8 rounded-xl border flex items-center justify-center bg-purple-50 text-purple-600 border-purple-100">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
              {loading ? (
                <div className="h-8 w-16 bg-gray-200 animate-pulse rounded-md" />
              ) : (
                stats.activeCustomers
              )}
            </div>
            <div className="flex items-center gap-1.5 pt-1 text-xs text-gray-400 font-normal">
              <span className="font-semibold text-purple-600">Unique Customers</span>
              <span>&bull;</span>
              <span>From Orders</span>
            </div>
          </div>
        </div>

        {/* Card 4: Pending Dispatch (Action Required) */}
        <div className="bg-white p-5 rounded-2xl sm:rounded-3xl border border-gray-200/90 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Pending Dispatch
            </span>
            <div className="w-8 h-8 rounded-xl border flex items-center justify-center bg-amber-50 text-amber-700 border-amber-200">
              <Truck className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 tracking-tight">
              {loading ? (
                <div className="h-8 w-16 bg-gray-200 animate-pulse rounded-md" />
              ) : (
                stats.pendingOrders
              )}
            </div>
            <div className="flex items-center gap-1.5 pt-1 text-xs text-gray-400 font-normal">
              <span className="font-semibold text-amber-700">Requires Action</span>
              <span>&bull;</span>
              <span>In processing</span>
            </div>
          </div>
        </div>

      </div>

      {/* Real Recent Orders Table (No mock data!) */}
      <div className="bg-white rounded-3xl border border-gray-200/90 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gray-900">
              Recent Customer Orders
            </h2>
            <p className="text-xs text-gray-400 font-normal">
              Real-time feed of placed orders from the database
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("orders")}
            className="text-xs font-bold text-white bg-brand-red hover:bg-brand-red-hover px-3.5 py-2 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Manage All Orders</span>
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-brand-red animate-spin mx-auto" />
            <p className="text-xs font-bold text-gray-600">Loading recent orders from database...</p>
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="text-base font-bold text-gray-900">No Orders Placed Yet</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
              Customer orders placed on the store will automatically appear here with live dispatch status.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-gray-50/80 text-gray-500 uppercase text-[10px] font-bold tracking-wider border-b border-gray-100">
                <tr>
                  <th className="px-5 py-3">Order ID</th>
                  <th className="px-5 py-3">Customer Name</th>
                  <th className="px-5 py-3">Delivery Area</th>
                  <th className="px-5 py-3">Ordered Items</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Date & Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-normal">
                {recentOrders.map((order) => (
                  <tr key={order.rawId || order.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-gray-900 whitespace-nowrap">
                      #{order.id}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-gray-900">{order.customer}</div>
                      {order.phone && (
                        <div className="text-[11px] text-gray-500 font-medium">
                          {order.phone}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-xs text-gray-600 max-w-[220px] truncate" title={order.area}>
                        {order.area}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600 max-w-xs truncate">
                      {order.items}
                    </td>
                    <td className="px-5 py-3.5 font-black text-brand-red whitespace-nowrap">
                      {order.total}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border capitalize ${getStatusBadge(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-gray-600 font-medium text-xs whitespace-nowrap">
                      {formatOrderDateTime(order.created_at, { includeYear: false })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
