declare module 'markdown-it-task-lists' {
  import type { MarkdownIt } from 'markdown-it'
  interface TaskListsOptions {
    enabled?: boolean
    label?: boolean
    labelAfter?: boolean
  }
  const plugin: (md: MarkdownIt, options?: TaskListsOptions) => void
  export default plugin
}

declare module 'markdown-it-table-of-contents' {
  import type { MarkdownIt } from 'markdown-it'
  interface TocOptions {
    includeLevel?: number[]
    containerClass?: string
    slugify?: (s: string) => string
    markerPattern?: RegExp
    listType?: 'ul' | 'ol'
    containerHeaderHtml?: string
    containerFooterHtml?: string
    transformLink?: (link: string) => string
  }
  const plugin: (md: MarkdownIt, options?: TocOptions) => void
  export default plugin
}

declare module 'markdown-it-footnote' {
  import type { MarkdownIt } from 'markdown-it'
  const plugin: (md: MarkdownIt) => void
  export default plugin
}

declare module 'markdown-it-emoji' {
  import type { MarkdownIt } from 'markdown-it'
  interface EmojiOptions {
    defs?: Record<string, string>
    enabled?: string[]
    shortcuts?: Record<string, string | string[]>
  }
  type EmojiPlugin = (md: MarkdownIt, options?: EmojiOptions) => void
  export const bare: EmojiPlugin
  export const light: EmojiPlugin
  export const full: EmojiPlugin
}

declare module 'markdown-it-highlightjs/core' {
  import type { HLJSApi } from 'highlight.js'
  import type { MarkdownIt } from 'markdown-it'
  interface HighlightOptions {
    hljs: HLJSApi
    auto?: boolean
    code?: boolean
    inline?: boolean
    ignoreIllegals?: boolean
  }
  const plugin: (md: MarkdownIt, options: HighlightOptions) => void
  export default plugin
}

declare module 'pdfmake/build/standard-fonts/Helvetica.js' {
  const fontContainer: import('pdfmake/interfaces').TFontContainer
  export default fontContainer
}

declare module 'pdfmake/build/standard-fonts/Courier.js' {
  const fontContainer: import('pdfmake/interfaces').TFontContainer
  export default fontContainer
}

declare module 'pdfmake/build/standard-fonts/Times.js' {
  const fontContainer: import('pdfmake/interfaces').TFontContainer
  export default fontContainer
}
