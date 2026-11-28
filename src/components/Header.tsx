"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCms } from "@/cms/store";

const links = [
  { href: "/#work", label: "Work" },
  { href: "/process", label: "Process" },
  { href: "/about", label: "About" },
];

export function Header() {
  const path = usePathname();
  const { site } = useCms().content;
  return (
    <header className="header">
      <div className="page header-inner">
        <Link href="/" className="wordmark">
          {site.name}
        </Link>
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="nav-link" aria-current={path === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          <a className="btn btn-primary" href={site.cal} target="_blank" rel="noreferrer" style={{ marginLeft: 6 }}>
            Book a call
          </a>
        </nav>
      </div>
    </header>
  );
}
