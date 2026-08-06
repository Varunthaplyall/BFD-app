import { redirect } from "next/navigation";
import { auth } from "@/auth.js";
import AccountDetails from "./_components/AccountDetails.js";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return <AccountDetails user={session.user} />;
}
