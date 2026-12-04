export const menuContent =
  'z-50 min-w-48 overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0'

export const menuItem =
  'flex h-9 cursor-default select-none items-center gap-2.5 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:text-muted-foreground'

export const menuItemDanger =
  'flex h-9 cursor-default select-none items-center gap-2.5 rounded-md px-2.5 text-sm text-destructive outline-none data-highlighted:bg-[color-mix(in_oklab,var(--destructive)_10%,transparent)] [&_svg]:text-destructive'

export const menuSeparator = 'my-1 h-px bg-border'

export const menuLabel = 'px-2.5 pt-2 pb-1 text-xs font-medium tracking-[0.02em] text-muted-foreground'
