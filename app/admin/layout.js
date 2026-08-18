// app/admin/layout.js
// Gate: only admins reach any /admin/* page. Non-admins are redirected to
// login (the proxy.js also enforces this on the matcher, but the page-level
// guard is the authoritative server check for rendered routes).
//
// The section navigation now lives as cards on the dashboard (app/admin/page.js)
// rather than a persistent top bar, so this layout only gates + renders children.
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session-callbacks.js";

export default async function AdminLayout({ children }) {
  const session = await requireAdmin();
  if (!session) redirect("/login");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {children}
    </div>
  );
}
