export interface Toast {
  id: number
  message: string
  tone: 'default' | 'error'
}

let toasts = $state<Toast[]>([])
let nextId = 1

export function getToasts(): Toast[] {
  return toasts
}

export function toast(message: string, tone: Toast['tone'] = 'default', ms = 4000): number {
  const id = nextId++
  toasts = [...toasts, { id, message, tone }]
  if (ms > 0) setTimeout(() => dismissToast(id), ms)
  return id
}

export function dismissToast(id: number): void {
  toasts = toasts.filter((t) => t.id !== id)
}
