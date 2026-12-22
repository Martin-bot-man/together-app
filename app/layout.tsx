import type { Metadata } from "next";
import { GatherProvider } from "../components/store";
import "./globals.css";
export const metadata: Metadata = {
  title: "Gather — Good plans start together",
  description: "Plan meaningful adventures with your favorite people.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <GatherProvider>{children}</GatherProvider>
      </body>
    </html>
  );
}
