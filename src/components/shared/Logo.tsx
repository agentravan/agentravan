import Link from "next/link";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6", className)} aria-hidden>
      <rect width="24" height="24" rx="5" fill="#1E40AF" />
      <path d="M6 7.5h3.1l2.9 7.6 2.9-7.6H18l-4.6 10H10.6L6 7.5Z" fill="#fff" />
      <path d="M14.6 17.5h3.4v-2.6" stroke="#34D399" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 font-semibold tracking-tight text-ink", className)}>
      <LogoMark />
      <span className="text-[15px]">{BRAND.name}</span>
    </Link>
  );
}
