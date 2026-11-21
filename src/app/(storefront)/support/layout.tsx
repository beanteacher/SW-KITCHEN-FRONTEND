import type { ReactNode } from "react";
import { SupportShell } from "@/widgets/support-shell";

export default function SupportLayout({ children }: { children: ReactNode }) {
  return <SupportShell>{children}</SupportShell>;
}
