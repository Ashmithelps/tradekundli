import type { Metadata } from "next";
import { DisclaimerContent } from "../_components/pages/DisclaimerContent";

export const metadata: Metadata = {
  title: "Disclaimer",
  description:
    "Investment advice nahi. Not investment advice, not SEBI-registered; calculations may differ from broker statements.",
  alternates: { canonical: "/disclaimer" },
};

export default function Page() {
  return <DisclaimerContent />;
}
