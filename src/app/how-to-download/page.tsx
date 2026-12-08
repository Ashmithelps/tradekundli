import type { Metadata } from "next";
import { HowToContent } from "../_components/pages/HowToContent";

export const metadata: Metadata = {
  title: "Zerodha tradebook kaise download karein | How to download your Zerodha tradebook",
  description:
    "Zerodha Console se F&O tradebook CSV download karne ke steps. Step-by-step guide to download your Zerodha F&O tradebook CSV from Console.",
  alternates: { canonical: "/how-to-download" },
};

export default function Page() {
  return <HowToContent />;
}
