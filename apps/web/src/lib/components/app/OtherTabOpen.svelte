<script lang="ts">
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'
</script>

<main class="grid h-dvh place-items-center bg-paper px-6">
  <div class="appear max-w-sm text-center" role="status">
    <PenciltLockup size={22} />
    <h1 class="mt-8 mb-0 font-display text-[28px] leading-tight font-medium tracking-tight text-balance">
      Close Pencilt in your other tabs
    </h1>
    <p class="mt-3 mb-0 text-[15px] leading-relaxed text-pretty text-muted-foreground">
      An older version of Pencilt is still open in another tab or window. Once you close it, your notes will open here.
    </p>
  </div>
</main>

<style>
  .appear {
    animation: appear 200ms ease-out 800ms both;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }
</style>
