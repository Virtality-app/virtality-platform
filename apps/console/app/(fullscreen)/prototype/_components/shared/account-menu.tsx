// PROTOTYPE: throwaway.
/* eslint-disable i18next/no-literal-string */
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { Languages, LogOut, SunMoon, UserIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@virtality/ui/components/dropdown-menu'
import PatientInitialsAvatar from '@/app/(app)/_components/patient-initials-avatar'
import useIsAuthed from '@/hooks/use-is-authed'
import { settings } from '@/i18n/settings'
import { useClientT } from '@/i18n/use-client-t'
import { cn } from '@/lib/utils'
import ChoiceSubmenu from './choice-submenu'
import { REST } from './rest-links'
import { useSignOut } from './use-sign-out'

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Same as this device' },
]
const LANGUAGE: Record<string, string> = { en: 'English', el: 'Ελληνικά' }

/** Everything that isn't starting a session, behind the clinician's photo. */
const AccountMenu = ({ className }: { className?: string }) => {
  const user = useIsAuthed().data?.user
  const { theme, setTheme } = useTheme()
  const { i18n } = useClientT('common')
  const language = i18n.resolvedLanguage
  const signOut = useSignOut()
  if (!user) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label='Your account and everything else'
        className={cn(
          'focus-visible:ring-ring/50 cursor-pointer rounded-full outline-none focus-visible:ring-[3px]',
          className,
        )}
      >
        <PatientInitialsAvatar
          name={user.name}
          image={user.image}
          className='size-11 text-sm'
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-60'>
        <DropdownMenuItem asChild className='h-10 text-base'>
          <Link href={`/prototype/account`}>
            <UserIcon /> Your profile
          </Link>
        </DropdownMenuItem>
        <ChoiceSubmenu
          icon={<SunMoon />}
          label='Theme'
          value={theme}
          options={THEMES}
          onChange={setTheme}
        />
        <ChoiceSubmenu
          icon={<Languages />}
          label='Language'
          value={language}
          options={settings.languages.map((value) => ({
            value,
            label: LANGUAGE[value] ?? value.toUpperCase(),
          }))}
          onChange={(value) => void i18n.changeLanguage(value)}
        />
        <DropdownMenuSeparator />
        {REST.map(({ label, href }) => (
          <DropdownMenuItem key={href} asChild className='h-10 text-base'>
            <Link href={href}>{label}</Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem asChild className='h-10 text-base'>
          <Link href='/prototype?guide=1'>Show me around again</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className='h-10 text-base'
          onSelect={() => void signOut()}
        >
          <LogOut /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default AccountMenu
