import { SITE_NAME } from "../lib/site.js";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-black/10 py-8 text-center text-sm text-zinc-500 dark:border-white/15">
      <p>
        &copy; {new Date().getFullYear()} {SITE_NAME}
      </p>
    </footer>
  );
}
