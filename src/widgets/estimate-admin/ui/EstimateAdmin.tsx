"use client";

import { EstimateManager } from "@/features/estimate-admin-list";
import { useMe } from "@/features/auth";

export default function EstimateAdmin() {
  const { data: me } = useMe();

  if (!me) return null;
  return <EstimateManager isAdmin={me.role === "ADMIN"} />;
}
