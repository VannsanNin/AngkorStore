import { Suspense, type ReactNode } from "react";
import { AccountShell } from "@/components/account/account-shell";
import { PageLoading } from "@/components/ui";

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<PageLoading label="Loading account…" />}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
