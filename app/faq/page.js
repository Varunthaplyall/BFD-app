import Link from "next/link";
import FaqList from "./_components/FaqList.js";

export const metadata = { title: "FAQ — Balaji Fancy Dress" };

const FAQS = [
  { q: "Do you rent costumes?", a: "Yes — most of our catalog can be rented for as few as one day. Pick your dates on the product page to see live availability." },
  { q: "Can you make a custom costume?", a: "Absolutely. Use the Request a Custom Costume form and our team will send a quotation after reviewing your character and event." },
  { q: "How does the security deposit work?", a: "Rentals include a refundable security deposit, returned once the costume comes back clean and undamaged." },
  { q: "Do you deliver?", a: "We offer both store pickup and home delivery depending on your location and the order." },
  { q: "Can I cancel a rental?", a: "You can cancel before pickup; refunds follow our standard policy and the deposit is returned in full if cancelled in time." },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Frequently asked questions</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Can&apos;t find what you need?{" "}
        <Link href="/custom-request" className="text-indigo-600 hover:underline dark:text-indigo-400">
          Request a custom costume
        </Link>{" "}
        or contact the store.
      </p>
      <div className="mt-8">
        <FaqList items={FAQS} />
      </div>
    </div>
  );
}
