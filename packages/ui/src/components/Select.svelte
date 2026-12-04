<script lang="ts">
  import type { HTMLSelectAttributes } from 'svelte/elements'

  interface Option {
    value: string
    label: string
  }

  type Props = {
    options: Option[]
    value?: string
    class?: string
  } & Omit<HTMLSelectAttributes, 'class' | 'value'>

  let { options, value = $bindable(), class: className = '', ...rest }: Props = $props()
</script>

<span class={['select', className]}>
  <select bind:value {...rest}>
    {#each options as option (option.value)}
      <option value={option.value}>{option.label}</option>
    {/each}
  </select>
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
</span>

<style>
  .select {
    position: relative;
    display: inline-block;
    width: 100%;
    color: var(--muted-foreground);
  }
  select {
    width: 100%;
    height: 40px;
    padding: 0 36px 0 12px;
    border: 1px solid var(--input);
    border-radius: var(--radius-md, 8px);
    appearance: none;
    background: var(--background);
    color: var(--foreground);
    font-family: var(--font-sans);
    font-size: 14px;
    cursor: pointer;
    transition: border-color var(--dur-fast) var(--ease-out-soft);
  }
  select:focus-visible {
    border-color: var(--ring);
  }
  svg {
    position: absolute;
    top: 50%;
    right: 12px;
    transform: translateY(-50%);
    pointer-events: none;
  }
</style>
