import Link from "next/link";
import SignOutButton from "./SignOutButton.js";

export default function AccountDetails({ user }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">My account</h1>
      <p>Name: {user.name}</p>
      <p>Email: {user.email}</p>
      <Link href="/account/orders" className="underline">Orders</Link>
      <SignOutButton />
    </div>
  );
}
