import React from "react";
import { AdminShell } from "../components/AdminShell";

// Authenticated admin/POS dashboard relies on live client/API session checks
export const instant = false;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
