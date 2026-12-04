<script lang="ts" generics="T extends string">
  interface Option {
    value: T
    label: string
  }

  interface Props {
    legend: string
    name: string
    options: Option[]
    value: T
    onchange: (value: T) => void
    size?: 'md' | 'sm'
    legendClass?: string
  }

  let { legend, name, options, value, onchange, size = 'md', legendClass = 'text-sm font-semibold' }: Props = $props()
</script>

<fieldset class="m-0 min-w-0 border-0 p-0">
  <legend class={['mb-2.5 p-0', legendClass]}>{legend}</legend>
  <div class="grid gap-2" style="grid-template-columns: repeat({options.length}, minmax(0, 1fr))">
    {#each options as option (option.value)}
      {@const checked = option.value === value}
      <label
        class={[
          'flex cursor-pointer items-center gap-2.5 rounded-md border transition-colors',
          size === 'md' ? 'h-11 px-3 text-sm' : 'h-9 justify-center px-2 text-[13px]',
          checked
            ? 'border-primary bg-accent font-medium'
            : 'border-border bg-card hover:border-[color-mix(in_oklab,var(--muted-foreground)_35%,var(--border))]'
        ]}>
        <input
          type="radio"
          {name}
          value={option.value}
          {checked}
          class="m-0 accent-primary"
          onchange={() => onchange(option.value)} />
        <span class="truncate">{option.label}</span>
      </label>
    {/each}
  </div>
</fieldset>
