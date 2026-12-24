// PROTOTYPE: throwaway. One setting in the account menu.
import type { ReactNode } from 'react'
import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@virtality/ui/components/dropdown-menu'

const ChoiceSubmenu = ({
  icon,
  label,
  value,
  options,
  onChange,
}: {
  icon: ReactNode
  label: string
  value?: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) => (
  <DropdownMenuSub>
    <DropdownMenuSubTrigger className='[&_svg]:text-muted-foreground h-10 gap-2 text-base [&_svg]:size-4'>
      {icon} {label}
    </DropdownMenuSubTrigger>
    <DropdownMenuPortal>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              className='h-10 text-base'
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuPortal>
  </DropdownMenuSub>
)

export default ChoiceSubmenu
