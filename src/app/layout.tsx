import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIMBADA v2 — Peta Aset Hidup Bumi Tapanuli Selatan",
  description:
    "Sistem Informasi Manajemen Barang Milik Daerah (BMD) Pemerintah Kabupaten Tapanuli Selatan — Peta Aset Hidup & Permendagri 108",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
