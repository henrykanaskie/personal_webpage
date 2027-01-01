/** What something was built with, as small tags. */
export default function StackTags({ stack }: { stack: string[] }) {
  if (!stack.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5 m-0 p-0 list-none" aria-label="Built with">
      {stack.map((t) => (
        <li
          key={t}
          className="bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08]"
          style={{ fontSize: 12, fontFamily: "var(--font-elevated)", padding: "2px 8px", borderRadius: 7, color: "var(--ink-2)" }}
        >
          {t}
        </li>
      ))}
    </ul>
  );
}
