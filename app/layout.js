import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header.js";
import Footer from "@/components/Footer.js";
import { CartProvider } from "@/components/CartProvider.js";
import RazorpayScript from "@/components/RazorpayScript.js";
import { auth } from "@/auth.js";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site.js";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_TAGLINE,
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_TAGLINE,
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }) {
  const session = await auth();
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <Header session={session} />
          <main className="flex-1">{children}</main>
          <Footer />
          <RazorpayScript />
        </CartProvider>
      </body>
    </html>
  );
}
