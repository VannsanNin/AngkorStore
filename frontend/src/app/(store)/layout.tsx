import { Suspense, type ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-surface"
      >
        Skip to content
      </a>
      <Suspense
        fallback={
          <div className="h-[104px] border-b border-border bg-surface" />
        }
      >
        <Header />
      </Suspense>
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
