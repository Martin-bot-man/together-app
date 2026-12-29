import Tracker from "../components/insights/tracker";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Gather — Good plans start together",
  description: "Compare destinations, vote with friends and plan a trip together.",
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
