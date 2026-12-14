"use client";

import { useLocale } from "@/components/locale-provider";

export interface Article {
  title: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
}

export function ArticlePage({ en, km }: { en: Article; km: Article }) {
  const { locale } = useLocale();
  const article = locale === "km" ? km : en;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
        {article.title}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
        {article.intro}
      </p>

      <div className="mt-8 space-y-6">
        {article.sections.map((section) => (
          <section
            key={section.heading}
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-bold text-zinc-900">
              {section.heading}
            </h2>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-zinc-700">
              {section.body.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
