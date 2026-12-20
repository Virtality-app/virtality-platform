import { EFFECTIVENESS_REPORT_COPY } from '@/lib/effectiveness-report-copy'
import type { LucideIcon } from 'lucide-react'
import {
  Bell,
  Boxes,
  Clapperboard,
  Contact,
  CreditCard,
  Dumbbell,
  Film,
  FolderOpen,
  Gamepad2,
  Grid3x3,
  Images,
  Languages,
  Layers,
  LayoutDashboard,
  LineChart,
  LinkIcon,
  Mail,
  Megaphone,
  MonitorPlay,
  Newspaper,
  Sparkles,
  TicketPercent,
  UserPlus,
  Users,
} from 'lucide-react'

export type SidebarNavItem = {
  title: string
  href: string
  icon: LucideIcon
}

export type SidebarNavGroup = {
  label?: string
  items: SidebarNavItem[]
}

export const sidebarNav: SidebarNavGroup[] = [
  {
    label: 'Overview',
    items: [
      { title: 'Dashboard', href: '/', icon: LayoutDashboard },
      {
        title: EFFECTIVENESS_REPORT_COPY.navLabel,
        href: '/effectiveness',
        icon: LineChart,
      },
    ],
  },
  {
    items: [{ title: 'Bucket', href: '/bucket', icon: FolderOpen }],
  },
  {
    label: 'Content',
    items: [
      { title: 'Partner logos', href: '/partner-logos', icon: Images },
      { title: 'Promo video', href: '/promo-video', icon: Clapperboard },
      { title: 'Mosaic', href: '/mosaic', icon: Grid3x3 },
      { title: 'Benefits', href: '/benefits', icon: Sparkles },
      { title: 'Features', href: '/features', icon: Layers },
      { title: 'Blog & News', href: '/blog', icon: Newspaper },
      { title: 'Email', href: '/email', icon: Mail },
      { title: 'Audiences', href: '/audiences', icon: Contact },
    ],
  },
  {
    label: 'Resources',
    items: [
      { title: 'Exercises', href: '/resources/exercises', icon: Dumbbell },
      {
        title: 'Immersive Videos',
        href: '/resources/immersive-videos',
        icon: Film,
      },
      { title: 'Games', href: '/resources/games', icon: Gamepad2 },
      {
        title: 'Game guides',
        href: '/resources/game-guides',
        icon: MonitorPlay,
      },
    ],
  },
  {
    label: 'Billing',
    items: [
      {
        title: 'Access Codes',
        href: '/trial-redeem-codes',
        icon: CreditCard,
      },
      {
        title: 'Headset inventory',
        href: '/headset-inventory',
        icon: Boxes,
      },
      {
        title: 'Coupon library',
        href: '/coupons',
        icon: TicketPercent,
      },
      {
        title: 'Campaign Window',
        href: '/campaign',
        icon: Megaphone,
      },
      { title: 'Renew triggers', href: '/renew-triggers', icon: Bell },
      { title: 'Customers', href: '/customers', icon: Users },
    ],
  },
  {
    label: 'Admin',
    items: [
      { title: 'Translations', href: '/translations', icon: Languages },
      { title: 'Tester Codes', href: '/tester-codes', icon: LinkIcon },
      { title: 'Create user', href: '/admin/create-user', icon: UserPlus },
    ],
  },
]
