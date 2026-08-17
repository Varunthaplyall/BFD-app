import AdminRentalCalendar from "./_components/AdminRentalCalendar.js";

export const metadata = {
  title: "Rental Calendar — Admin · Balaji Fancy Dress",
};

export default function AdminRentalsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <AdminRentalCalendar />
    </div>
  );
}
