import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold tracking-widest text-emerald-700 uppercase">
        404
      </p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-zinc-900">
        We could not find that page
      </h1>
      <p className="mt-3 text-sm text-zinc-600">
        The link may be broken, or the product may no longer be available.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Go home
        </Link>
        <Link
          href="/products"
          className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          Browse products
        </Link>
      </div>
    </div>
  );
}
