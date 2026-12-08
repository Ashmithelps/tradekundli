import type { Metadata } from "next";
import { KundliApp } from "./_components/KundliApp";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <KundliApp />;
}
