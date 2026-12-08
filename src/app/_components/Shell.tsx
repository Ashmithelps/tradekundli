"use client";

import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header, type FileInfo } from "./Header";

export function Shell({
  children,
  file,
  onReset,
  onShare,
}: {
  children: ReactNode;
  file?: FileInfo;
  onReset?: () => void;
  onShare?: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1120px] flex-col px-5 sm:px-10">
      <Header file={file} onReset={onReset} onShare={onShare} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
