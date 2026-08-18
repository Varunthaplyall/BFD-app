import { redirect } from "next/navigation";
import { auth } from "@/auth.js";
import OrdersOrEmpty from "./_components/OrdersOrEmpty.js";

export const metadata = { title: "My orders" };

export default async function OrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl">My orders</h1>
      <OrdersOrEmpty />
    </div>
  );
}
