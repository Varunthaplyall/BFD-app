"use client";

import { createContext, useContext, useReducer, useEffect } from "react";
import { loadCart, saveCart } from "@/lib/cart/storage.js";
import { addItem, updateQty, removeItem, cartSubtotal, cartCount } from "@/lib/cart/cart.js";

const CartContext = createContext(null);

function cartReducer(state, action) {
  switch (action.type) {
    case "INIT":
      return { ...state, items: action.payload, initialized: true };
    case "ADD":
      return { ...state, items: addItem(state.items, action.payload) };
    case "UPDATE":
      return { ...state, items: updateQty(state.items, action.payload.key, action.payload.qty) };
    case "REMOVE":
      return { ...state, items: removeItem(state.items, action.payload) };
    case "CLEAR":
      return { ...state, items: [] };
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, {
    items: [],
    initialized: false,
  });

  useEffect(() => {
    dispatch({ type: "INIT", payload: loadCart() });
  }, []);

  useEffect(() => {
    if (state.initialized) saveCart(state.items);
  }, [state.items, state.initialized]);

  const add = (item) => dispatch({ type: "ADD", payload: item });
  const update = (key, qty) => dispatch({ type: "UPDATE", payload: { key, qty } });
  const remove = (key) => dispatch({ type: "REMOVE", payload: key });
  const clear = () => dispatch({ type: "CLEAR" });

  const totalItems = cartCount(state.items);
  const subtotal = cartSubtotal(state.items);

  return (
    <CartContext.Provider value={{ items: state.items, initialized: state.initialized, addItem: add, updateQty: update, removeItem: remove, clearCart: clear, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}