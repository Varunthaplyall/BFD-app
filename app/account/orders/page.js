import { redirect } from "next/navigation";
import { auth } from "@/auth.js";
import EmptyOrders from "../_components/EmptyOrders.js";

export const metadata = { title: "My orders" };

export default async function OrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <EmptyOrders />;
}
