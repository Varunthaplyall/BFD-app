export const metadata = { title: "Store & Contact — Balaji Fancy Dress" };

const STORES = [
  { name: "Balaji Fancy Dress — Main Store", address: "MG Road, Dehradun, Uttarakhand", hours: "10:00 AM – 8:00 PM, all days" },
  { name: "Balaji Fancy Dress — City Hub", address: "Rajpur Road, Dehradun, Uttarakhand", hours: "11:00 AM – 9:00 PM, Tue–Sun" },
];

export default function StorePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold">Store &amp; contact</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Visit us for fittings, pickup and returns. Home delivery is available in select areas.
      </p>
      <ul className="mt-8 space-y-6">
        {STORES.map((s) => (
          <li key={s.name} className="rounded-lg border border-black/10 p-5 dark:border-white/15">
            <p className="font-semibold">{s.name}</p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{s.address}</p>
            <p className="mt-1 text-sm text-zinc-500">Hours: {s.hours}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
