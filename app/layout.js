import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header.js";
import Footer from "@/components/Footer.js";
import { CartProvider } from "@/components/CartProvider.js";
import RazorpayScript from "@/components/RazorpayScript.js";
import { auth } from "@/auth.js";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Clothing Store",
  description: "Online clothing store.",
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
