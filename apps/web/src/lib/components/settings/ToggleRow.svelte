<script lang="ts">
  interface Props {
    label: string
    description?: string
    checked: boolean
    onchange: (checked: boolean) => void
  }

  let { label, description, checked, onchange }: Props = $props()
  const uid = $props.id()
  const id = `toggle-${uid}`
</script>

<div class="flex min-h-11 items-start justify-between gap-6 py-1">
  <label for={id} class="min-w-0 cursor-pointer">
    <span class="block text-sm font-medium">{label}</span>
    {#if description}<span class="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{description}</span>{/if}
  </label>
  <input
    {id}
    type="checkbox"
    role="switch"
    {checked}
    aria-checked={checked}
    class="peer relative mt-0.5 h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full border border-border bg-muted transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-[18px] before:rounded-full before:bg-card before:shadow-sm before:transition-transform checked:border-primary checked:bg-primary checked:before:translate-x-4"
    onchange={(event) => onchange(event.currentTarget.checked)} />
</div>
