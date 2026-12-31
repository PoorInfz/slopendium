import { useDictionary } from "#dictionary";
import Link from "next/link";

type CategoryFilterProps = {
  options: { value: string; label: string }[];
  current: string | undefined;
  href: (value: string | undefined) => string;
};

export function CategoryFilter({ options, current, href }: CategoryFilterProps) {
  const { thread } = useDictionary();
  return (
    <nav aria-label={thread.category} className="flex flex-wrap gap-2">
      {[{ value: undefined, label: thread.all }, ...options].map(({ value, label }) => (
        <Link
          key={value ?? "todo"}
          href={href(value)}
          scroll={false}
          aria-current={current === value ? "true" : undefined}
          className="key"
        >
          <span aria-hidden className="led" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
