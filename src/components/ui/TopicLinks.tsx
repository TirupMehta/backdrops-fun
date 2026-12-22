import Link from "next/link";
import { TOPICS } from "@/lib/topics";

export default function TopicLinks({ except }: { except?: string }) {
  return (
    <ul className="mt-6 flex flex-wrap gap-2">
      {TOPICS.filter((t) => t.slug !== except).map((t) => (
        <li key={t.slug}>
          <Link
            href={`/backgrounds/${t.slug}`}
            className="flex h-11 items-center rounded-full bg-fill px-5 text-[15px] font-[450] transition-colors hover:bg-fill-hover"
          >
            {t.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
