"use client";

import Link from "next/link";
import { useCart } from "./CartProvider.js";

export default function CartLink() {
  const { totalItems } = useCart();
  return (
    <Link href="/cart" className="flex items-center gap-1 text-sm font-medium hover:underline">
      Cart{totalItems > 0 && <span className="relative top-[-2px] text-xs bg-black text-white px-1.5 rounded-full dark:bg-white dark:text-black">{totalItems}</span>}
    </Link>
  );
}