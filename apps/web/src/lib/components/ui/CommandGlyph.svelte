<script lang="ts">
  import type { CommandIcon } from '#lib/commands.ts'
  import BookMarked from '@lucide/svelte/icons/book-marked'
  import BookOpen from '@lucide/svelte/icons/book-open'
  import Columns2 from '@lucide/svelte/icons/columns-2'
  import Copy from '@lucide/svelte/icons/copy'
  import Download from '@lucide/svelte/icons/download'
  import FileCode from '@lucide/svelte/icons/file-code-2'
  import FileDown from '@lucide/svelte/icons/file-down'
  import FileText from '@lucide/svelte/icons/file-text'
  import FolderInput from '@lucide/svelte/icons/folder-input'
  import FolderPlus from '@lucide/svelte/icons/folder-plus'
  import Hash from '@lucide/svelte/icons/hash'
  import History from '@lucide/svelte/icons/history'
  import Image from '@lucide/svelte/icons/image'
  import Import from '@lucide/svelte/icons/import'
  import Keyboard from '@lucide/svelte/icons/keyboard'
  import Monitor from '@lucide/svelte/icons/monitor'
  import Moon from '@lucide/svelte/icons/moon'
  import PanelLeft from '@lucide/svelte/icons/panel-left'
  import Pencil from '@lucide/svelte/icons/pencil-line'
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import ScrollText from '@lucide/svelte/icons/scroll-text'
  import Settings2 from '@lucide/svelte/icons/settings-2'
  import Sun from '@lucide/svelte/icons/sun'
  import TextCursorInput from '@lucide/svelte/icons/text-cursor-input'
  import Trash2 from '@lucide/svelte/icons/trash-2'

  let { icon, size = 18 }: { icon: CommandIcon; size?: number } = $props()

  const icons = {
    pdf: FileDown,
    html: FileCode,
    markdown: Hash,
    image: Image,
    note: FileText,
    folder: FolderPlus,
    write: Pencil,
    split: Columns2,
    read: BookOpen,
    library: PanelLeft,
    settings: Settings2,
    sun: Sun,
    moon: Moon,
    monitor: Monitor,
    paper: ScrollText,
    rename: TextCursorInput,
    move: FolderInput,
    copy: Copy,
    trash: Trash2,
    history: History,
    epub: BookMarked,
    import: Import,
    download: Download,
    update: RefreshCw,
    keyboard: Keyboard
  }

  const Icon = $derived(icons[icon])
</script>

<Icon {size} aria-hidden="true" />
