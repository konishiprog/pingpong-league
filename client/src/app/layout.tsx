import type { Metadata } from "next";
import { translate } from "@/lib/translate";
import "./globals.css";

export const metadata: Metadata = {
  title: translate("app.title"),
  description: translate("app.description"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
