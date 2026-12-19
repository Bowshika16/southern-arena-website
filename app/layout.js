import { Outfit } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], display: "swap" });

export const metadata = {
  title: { default: "Southern Arena Stadium · Official match tickets, Bo", template: "%s · Southern Arena Stadium" },
  description: "Book official football match tickets for Southern Arena Stadium in Bo, Sierra Leone. Pay online and enter with a QR ticket on your phone.",
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#071B32" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${outfit.variable} antialiased`}>
      <body className="min-h-screen flex flex-col">
        <noscript><style>{`.reveal{opacity:1;transform:none}.sm-wait svg{opacity:1}`}</style></noscript>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-lg focus:bg-eagle focus:px-4 focus:py-2 focus:font-semibold">Skip to content</a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
