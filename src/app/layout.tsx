import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ClearSign AI – Zrozum swoją umowę",
  description:
    "Prześlij umowę w PDF. ClearSign AI wyjaśni ją prostym językiem i wskaże niebezpieczne klauzule w ciągu sekund.",
  keywords: [
    "analiza umowy",
    "AI prawnik",
    "red flags w umowie",
    "rozumienie umów",
    "PDF analiza",
  ],
  openGraph: {
    title: "ClearSign AI",
    description: "Analizuj umowy PDF za pomocą sztucznej inteligencji",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className="dark">
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
