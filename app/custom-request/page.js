import Link from "next/link";
import CustomRequestForm from "./_components/CustomRequestForm.js";

export const metadata = {
  title: "Custom Costume Request — Balaji Fancy Dress",
  description: "Can't find what you need? Tell us your character and we'll make it.",
};

export default function CustomRequestPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Custom costume request</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Don&apos;t see what you&apos;re looking for? Describe the costume and we&apos;ll craft it for you.
        Our team reviews every request and sends a quotation.
      </p>
      <div className="mt-6">
        <CustomRequestForm />
      </div>
      <p className="mt-6 text-sm">
        <Link href="/products" className="text-indigo-600 hover:underline dark:text-indigo-400">
          Or browse ready costumes →
        </Link>
      </p>
    </div>
  );
}
