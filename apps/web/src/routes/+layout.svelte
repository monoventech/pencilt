<script lang="ts">
  import { routeExternalLinks } from '#lib/external-links.ts'
  import { isCapacitor, isTauri } from '#lib/platform.ts'
  import { flushSaves, initLibrary, library, refreshFromDisk } from '#lib/stores/library.svelte.ts'
  import { applyPrefs } from '#lib/stores/prefs.svelte.ts'
  import { setPhoneScreen, ui } from '#lib/stores/ui.svelte.ts'
  import { ensurePaperStyles } from '@pencilt/editor'
  import { onMount, type Snippet } from 'svelte'
  import '../app.css'

  let { children }: { children: Snippet } = $props()

  let shown = false

  async function showWindow() {
    if (shown || !isTauri()) return
    shown = true
    try {
      const { getCurrentWebviewWindow } = await import('@tauri-apps/api/webviewWindow')
      await getCurrentWebviewWindow().show()
    } catch (err) {
      console.error('[layout] Could not show the window:', err)
    }
  }

  $effect(() => {
    if (library.loaded) void showWindow()
  })

  onMount(() => {
    applyPrefs()
    ensurePaperStyles()
    void initLibrary()
    void navigator.storage?.persist?.()
    const safety = setTimeout(() => void showWindow(), 3000)

    const onBeforeUnload = () => void flushSaves()
    const onFocus = () => void refreshFromDisk()
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') void flushSaves()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)

    if (isTauri()) {
      import('@tauri-apps/plugin-opener')
        .then(({ openUrl }) => routeExternalLinks((url) => void openUrl(url)))
        .catch(() => {})
    }

    if (isCapacitor()) {
      import('@capacitor/splash-screen').then(({ SplashScreen }) => SplashScreen.hide()).catch(() => {})
      import('@capacitor/status-bar')
        .then(({ StatusBar }) => StatusBar.setOverlaysWebView({ overlay: true }))
        .catch(() => {})
      let fullHeight = window.innerHeight
      import('@capacitor/keyboard')
        .then(({ Keyboard }) => {
          void Keyboard.addListener('keyboardDidShow', (info) => {
            const resized = window.innerHeight < fullHeight
            const overlap = resized ? 0 : info.keyboardHeight
            document.documentElement.style.setProperty('--keyboard-height', `${overlap}px`)
          })
          void Keyboard.addListener('keyboardWillHide', () => {
            document.documentElement.style.setProperty('--keyboard-height', '0px')
          })
          void Keyboard.addListener('keyboardDidHide', () => {
            fullHeight = window.innerHeight
          })
        })
        .catch(() => {})
      import('@capacitor/app')
        .then(({ App }) => {
          void App.addListener('backButton', () => {
            if (ui.paletteOpen) return
            if (ui.phone && ui.phoneScreen === 'note') setPhoneScreen('library')
            else void App.minimizeApp()
          })
          void App.addListener('pause', () => void flushSaves())
        })
        .catch(() => {})
    }

    return () => {
      clearTimeout(safety)
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  })
</script>

{@render children()}
