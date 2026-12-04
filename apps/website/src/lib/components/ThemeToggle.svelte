<script lang="ts">
  import Moon from '@lucide/svelte/icons/moon'
  import Sun from '@lucide/svelte/icons/sun'
  import { onMount } from 'svelte'

  let dark = $state(false)

  onMount(() => {
    dark = document.documentElement.classList.contains('dark')
  })

  function toggle() {
    dark = !dark
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111316' : '#fefcf8')
    try {
      localStorage.setItem('pencilt-site-theme', dark ? 'dark' : 'light')
    } catch {
      // The choice lasts for this visit if storage is blocked.
    }
  }
</script>

<button
  type="button"
  class="grid size-11 place-items-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-muted"
  aria-label={dark ? 'Switch to light' : 'Switch to dark'}
  aria-pressed={dark}
  onclick={toggle}>
  {#if dark}<Sun size={18} />{:else}<Moon size={18} />{/if}
</button>
