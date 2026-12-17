"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import { Product } from "@/data/mockData";
import { useCart } from "@/context/CartContext";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
  items?: CartItem[];
  onUpdateQuantity?: (productId: string, quantity: number) => void;
  onRemoveItem?: (productId: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
  items: propItems,
  onUpdateQuantity: propOnUpdateQuantity,
  onRemoveItem: propOnRemoveItem,
}) => {
  const cart = useCart();

  const isOpen = propIsOpen !== undefined ? propIsOpen : cart.isCartOpen;
  const onClose = propOnClose || cart.closeCart;
  const items = propItems || cart.cartItems;
  const onUpdateQuantity = propOnUpdateQuantity || cart.updateQuantity;
  const onRemoveItem = propOnRemoveItem || cart.removeItem;

  if (!isOpen) return null;

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 w-full sm:max-w-md flex">
        <div className="w-full h-full bg-white shadow-2xl flex flex-col overflow-hidden">
          
          {/* Header */}
          <div className="px-4 py-4 sm:p-6 bg-zinc-900 text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6 text-[#fdd602] shrink-0" />
              <h2 className="text-lg sm:text-xl font-black truncate">
                Your Cart ({items.length})
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-gray-300 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
              aria-label="Close Cart"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto px-3.5 py-2 sm:p-6 divide-y divide-gray-100">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 text-gray-500 space-y-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
                  <ShoppingBag className="w-8 h-8 sm:w-10 sm:h-10" />
                </div>
                <p className="text-base sm:text-lg font-black text-gray-800">
                  Your cart is empty
                </p>
                <p className="text-xs sm:text-base text-gray-500 max-w-xs font-medium px-2">
                  Add daily essentials like Sugar, Milk, or Rice to get started!
                </p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.product.id}
                  className="py-3.5 sm:py-4 flex items-center gap-2.5 sm:gap-4"
                >
                  {/* Thumbnail */}
                  <div className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                    <Image
                      src={item.product.image}
                      alt={item.product.name}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 text-left">
                    <h4 className="text-sm sm:text-lg font-black text-gray-900 truncate">
                      {item.product.name}
                    </h4>
                    <p className="text-xs sm:text-sm text-gray-600 font-bold truncate">
                      {item.product.weight}
                    </p>
                    <p className="text-sm sm:text-lg font-black text-gray-950 mt-0.5 sm:mt-1">
                      ₹{item.product.price * item.quantity}
                    </p>
                  </div>

                  {/* Quantity controls + Delete */}
                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                    <div className="flex items-center gap-0.5 sm:gap-1.5 border border-gray-200 rounded-lg p-0.5 sm:p-1 bg-gray-50">
                      <button
                        onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                        className="p-1 text-gray-600 hover:text-brand-red rounded hover:bg-white transition-colors cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                      <span className="w-6 sm:w-7 text-center text-xs sm:text-sm font-black text-gray-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                        className="p-1 text-gray-600 hover:text-emerald-600 rounded hover:bg-white transition-colors cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => onRemoveItem(item.product.id)}
                      className="p-1.5 sm:p-2 text-gray-400 hover:text-brand-red rounded-lg transition-colors cursor-pointer shrink-0"
                      title="Remove item"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer: Cart Total & Checkout Button */}
          {items.length > 0 && (
            <div className="p-4 sm:p-6 bg-gray-50 border-t border-gray-200 space-y-3 shrink-0">
              <div className="flex justify-between items-center gap-2 font-black text-gray-950 text-lg sm:text-xl">
                <span>Total Amount</span>
                <span className="shrink-0">₹{totalAmount}</span>
              </div>

              <Link
                href="/checkout"
                onClick={onClose}
                className="w-full bg-brand-red hover:bg-brand-red-hover active:scale-98 text-white font-bold text-sm sm:text-base py-3 sm:py-3.5 px-4 rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              </Link>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
