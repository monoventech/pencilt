<svg
  aria-hidden="true"
  viewBox="0 0 400 260"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  class="block h-auto w-full">
  <g transform="translate(120 0) rotate(-30 150 112)">
    <path d="M60 100 C110 99.4 170 100.6 230 100 M60 124 C110 124.6 170 123.4 230 124" />
    <path d="M61 108 C120 108.5 180 107.6 229 108 M61 116 C120 115.6 180 116.5 229 116" stroke-opacity="0.45" />
    <path d="M230 99 H252 V125 H230 Z" />
    <path d="M238 99 V125 M245 99 V125" />
    <path d="M252 100.5 H264 Q274 100.5 274 112 Q274 123.5 264 123.5 H252" />
    <path d="M60 100 Q56.5 104 60 108 Q56.5 112 60 116 Q56.5 120 60 124" />
    <path d="M60 100 L37 110 M60 124 L37 114" />
    <path d="M37 110 L29 112 L37 114 Z" fill="currentColor" />
  </g>
  <path
    class="scribble"
    d="M10 176 c8 -14 16 -14 14 -2 c-2 10 -10 8 -6 -2 c5 -12 16 -12 18 0 c1 8 -6 9 -4 1 c3 -11 15 -12 18 -1 c2 7 -4 8 -2 0 c3 -10 14 -11 17 0 c3 9 12 6 18 -1 c6 -7 14 -6 20 -2 c8 5 16 3 24 -1 c10 -4 22 -2 39 4"
    stroke="var(--primary)"
    stroke-width="2.5" />
  <path d="M12 214 H262 M12 236 H196" stroke-opacity="0.5" />
</svg>

<style>
  .scribble {
    stroke-dasharray: 320;
    stroke-dashoffset: 320;
    animation: write var(--dur-demo, 600ms) var(--ease-out-soft) 300ms forwards;
    animation-duration: 1200ms;
  }
  @keyframes write {
    to {
      stroke-dashoffset: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .scribble {
      animation: none;
      stroke-dashoffset: 0;
    }
  }
</style>
