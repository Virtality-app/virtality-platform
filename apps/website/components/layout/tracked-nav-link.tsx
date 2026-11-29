'use client'

import type { ComponentProps, MouseEvent } from 'react'
import Link from 'next/link'
import {
  captureWebsiteEvent,
  type NavLinkTarget,
} from '@/lib/analytics-contract'

type TrackedNavLinkProps = ComponentProps<typeof Link> & {
  navTarget: NavLinkTarget
}

/** A nav link that sends `nav_link_clicked`. Works inside `asChild` slots. */
const TrackedNavLink = ({
  navTarget,
  onClick,
  ...props
}: TrackedNavLinkProps) => (
  <Link
    {...props}
    onClick={(event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event)
      captureWebsiteEvent('nav_link_clicked', { target: navTarget })
    }}
  />
)

export default TrackedNavLink
