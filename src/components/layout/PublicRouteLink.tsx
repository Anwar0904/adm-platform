import Link from "next/link";
import type { ComponentProps } from "react";

type PublicRouteLinkProps = ComponentProps<typeof Link>;

/** Keep form validation code out of routes where a visitor has not chosen a lead journey. */
export default function PublicRouteLink({ href, prefetch, ...props }: PublicRouteLinkProps) {
  const pathname = typeof href === "string" ? href.split(/[?#]/, 1)[0] : href.pathname;
  const isLeadForm = pathname === "/contact" || pathname === "/consultation";

  return <Link href={href} prefetch={prefetch ?? (isLeadForm ? false : undefined)} {...props} />;
}
