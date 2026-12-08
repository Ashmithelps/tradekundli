import type { Metadata } from "next";
import { PrivacyContent } from "../_components/pages/PrivacyContent";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "Aapki trade file browser se bahar nahi jaati. Your trade file never leaves your browser; see exactly what anonymous analytics we count.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <PrivacyContent />;
}
