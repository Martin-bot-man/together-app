import Tracker from "../components/insights/tracker";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Gather — Plan trips together and create photo books",
  description: "Discover destinations, plan trips with friends and turn your photos into keepsakes.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Tracker/>
        {children}
      </body>
    </html>
  );
}
