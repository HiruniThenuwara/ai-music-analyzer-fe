"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sections } from "@/lib/sections";

const mainPages = sections.filter(({ slug }) => ["", "training", "analysis", "history", "assistant"].includes(slug));

export function Navigation() {
  const current = usePathname();
  return (
    <nav aria-label="Main navigation" className="simple-nav">
      <ul>{mainPages.map(({ slug, title, icon: Icon }) => {
        const href = `/${slug}`;
        return <li key={slug}><Link href={href} aria-current={current === href ? "page" : undefined}>
          <Icon size={17} aria-hidden="true" />{title}
        </Link></li>;
      })}</ul>
    </nav>
  );
}
