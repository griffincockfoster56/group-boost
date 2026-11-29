import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Group Boost",
  description: "Open-source boost groups for X. Know when your group posts. Show up first.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
