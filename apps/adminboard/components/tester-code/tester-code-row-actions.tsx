'use client'

import { DeleteTesterCodeDialog } from '@/components/tester-code/delete-tester-code-dialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useDropdownMenu } from '@/hooks/use-dropdown-menu-action'
import { notify } from '@/lib/notify'
import type { TesterCode } from '@virtality/db'
import { Copy, Ellipsis, Trash2 } from 'lucide-react'
import { useState } from 'react'

export function TesterCodeRowActions({
  testerCode,
}: {
  testerCode: TesterCode
}) {
  const { open, setOpen, runAfterClose } = useDropdownMenu()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const copy = (value: string, label: string) => {
    void navigator.clipboard.writeText(value)
    notify.success(`${label} copied`)
  }

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            size='icon'
            variant='ghost'
            className='size-6'
            aria-label={`Actions for ${testerCode.code}`}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent id='actions'>
          <DropdownMenuItem onSelect={() => copy(String(testerCode.id), 'ID')}>
            <Copy />
            Copy ID
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => copy(testerCode.code, 'Code')}>
            <Copy />
            Copy Code
          </DropdownMenuItem>
          <DropdownMenuItem
            variant='destructive'
            onSelect={() => runAfterClose(() => setDeleteOpen(true))}
          >
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteTesterCodeDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        testerCode={testerCode}
      />
    </>
  )
}
