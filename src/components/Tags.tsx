import Link from "next/link";

export function TagList({ tags, className = "" }: { tags: string[] | null | undefined; className?: string }) {
  if (!tags?.length) return null;
  return (
    <span className={`inline-flex flex-wrap gap-1 align-middle ${className}`}>
      {tags.map((t) => (
        <Link key={t} href={`/tags/${t}`} className="rounded bg-orange-50 px-1.5 py-px font-mono text-[11px] text-orange-800 ring-1 ring-orange-200 hover:bg-orange-100">
          #{t}
        </Link>
      ))}
    </span>
  );
}

export function TagField({ defaultValue, hint }: { defaultValue?: string[]; hint?: string }) {
  return (
    <div>
      <label className="label" htmlFor="tags">Tags <span className="font-normal text-stone-500">(comma-separated, up to 8)</span></label>
      <input className="field font-mono" id="tags" name="tags" placeholder="python, data, beginner-friendly" defaultValue={defaultValue?.join(", ")} />
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}
