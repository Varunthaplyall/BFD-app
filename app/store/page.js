export const metadata = { title: "Store & Contact — Balaji Fancy Dress" };

const STORES = [
  {
    name: "Balaji Fancy Dress",
    address:
      "91, Street, Gali Number 2, Karhera Colony, Mohan Nagar, Sahibabad, Ghaziabad, Uttar Pradesh 201007",
    hours: "10:00 AM – 8:00 PM, all days",
    mapUrl: "https://maps.app.goo.gl/Nr8tTZjvYfJAQxs28",
  },
];

export default function StorePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-ink">Store &amp; contact</h1>
      <p className="mt-2 text-ink/70">
        Visit us for fittings, pickup and returns. Home delivery is available in select areas.
      </p>
      <ul className="mt-8 space-y-6">
        {STORES.map((s) => (
          <li key={s.name} className="rounded-lg border border-ink/10 p-5">
            <p className="font-semibold text-ink">{s.name}</p>
            <p className="mt-1 text-sm text-ink/70">{s.address}</p>
            <p className="mt-1 text-sm text-ink/60">Hours: {s.hours}</p>
            <a
              href={s.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-medium text-coral hover:underline"
            >
              Get directions
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
