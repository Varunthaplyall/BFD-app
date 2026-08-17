import AdminCoupons from "./_components/AdminCoupons.js";

export const metadata = {
  title: "Coupons — Admin · Balaji Fancy Dress",
};

export default function AdminCouponsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <AdminCoupons />
    </div>
  );
}
