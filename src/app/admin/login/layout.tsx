import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hyrje në Panelin Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
