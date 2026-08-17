import AdminReviews from "./_components/AdminReviews.js";

export const metadata = {
  title: "Review Moderation — Admin · Balaji Fancy Dress",
};

export default function AdminReviewsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <AdminReviews />
    </div>
  );
}
