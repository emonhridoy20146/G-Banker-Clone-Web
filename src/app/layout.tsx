import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Ashar Alo Sarvik Gram Unnoyon Somobay Somiti Limited";

export const metadata: Metadata = {
  title: { default: appName, template: `%s · ${appName}` },
  description: "Micro-finance management system",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
