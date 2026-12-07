import Link from "next/link";

export function DemoBanner() {
  return (
    <div role="note" aria-label="Demo site notice" className="border-b-2 border-amber-500 bg-amber-300 px-4 py-2 text-center text-sm font-medium text-amber-950">
      <strong className="font-extrabold uppercase tracking-wide">Demo site:</strong>{" "}
      every group, event, person and discussion here is <strong>fake, generated data</strong>. Do not rely on anything you see here.{" "}
      <Link href="/about" className="underline underline-offset-2">About this demo</Link>
    </div>
  );
}
