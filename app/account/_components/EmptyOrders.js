import Link from "next/link";

export default function EmptyOrders() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">My orders</h1>
      <p>You haven&apos;t placed any orders yet.</p>
      <Link href="/products" className="underline">Shop now</Link>
    </div>
  );
}
