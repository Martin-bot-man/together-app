import Tracker from "../components/insights/tracker";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  manifest:"/manifest.webmanifest",
  icons:{apple:"/gather-sun-apple.png"},
  appleWebApp:{capable:true,title:"Gather"},
  title: "Gather — Photo books, custom caps and gifts",
  description: "Create photo books, calendars, personalised hats and gifts with your photos.",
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
