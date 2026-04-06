import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// ✅ Optional (only if you use react-pdf)
// import "react-pdf/dist/Page/TextLayer.css";
// import "react-pdf/dist/Page/AnnotationLayer.css";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PDF Compare Tool",
  description: "Compare PDFs and highlight differences",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        {children}
      </body>
    </html>
  );
}