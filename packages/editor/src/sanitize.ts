import DOMPurify from 'dompurify'

/**
 * Strict DOMPurify configuration for markdown-rendered HTML.
 * Uses an explicit allowlist of only the tags and attributes
 * that markdown-it (with our plugins) can produce.
 *
 * This is a defense-in-depth layer — markdown-it already has
 * html: false, so raw HTML in user content is escaped. This
 * config ensures that even if markdown-it or a plugin is
 * compromised, only safe markup can reach the DOM.
 */
const PURIFY_CONFIG = {
  RETURN_TRUSTED_TYPE: false as const,
  ALLOWED_TAGS: [
    // Text formatting
    'p',
    'strong',
    'em',
    'b',
    'i',
    's',
    'del',
    'mark',
    'sup',
    'sub',
    'br',
    'small',
    // Headings
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    // Lists
    'ul',
    'ol',
    'li',
    // Links & images
    'a',
    'img',
    // Code
    'code',
    'pre',
    // Block elements
    'blockquote',
    'hr',
    'div',
    'span',
    // Tables
    'table',
    'thead',
    'tbody',
    'tfoot',
    'tr',
    'th',
    'td',
    'caption',
    // Task list checkboxes
    'input',
    'label',
    // Sections (anchor plugin, footnotes)
    'section'
  ],
  ALLOWED_ATTR: [
    // Links
    'href',
    'target',
    'rel',
    // Images
    'src',
    'alt',
    'title',
    'width',
    'height',
    // IDs and classes (anchors, TOC, highlight.js)
    'id',
    'class',
    // Task list inputs
    'checked',
    'disabled',
    'type',
    // Table cells
    'colspan',
    'rowspan',
    // Inline styles (added post-sanitization by PDF export for syntax highlighting;
    // included here so the allowlist stays consistent if pipeline order changes)
    'style'
  ],
  // Only allow http(s) and mailto — blocks javascript:, data:, vbscript:, file:, etc.
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  // Prevent DOM clobbering attacks
  SANITIZE_DOM: true
}

export function sanitizeHTML(html: string): string {
  return DOMPurify.sanitize(html, PURIFY_CONFIG)
}

export function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
