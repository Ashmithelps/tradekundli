"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { currentRef, track } from "@/lib/analytics";

/** Counts a visit per page and remembers ?ref= for the session. Sends no page content. */
export function PageviewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    currentRef(); // store ?ref= even when analytics is off (feedback forms use it)
    track({ name: "pageview", props: {} });
  }, [pathname]);
  return null;
}
