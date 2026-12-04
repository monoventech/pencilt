export type DialogState =
  | { kind: 'renameNote'; id: string }
  | { kind: 'renameFolder'; id: string }
  | { kind: 'newFolder'; parentId: string | null }
  | { kind: 'moveNote'; id: string }
  | { kind: 'deleteNote'; id: string }
  | { kind: 'deleteFolder'; id: string }
  | { kind: 'history'; id: string }
  | { kind: 'exportBook'; folderId: string }
  | null

let current = $state<DialogState>(null)

export function getDialog(): DialogState {
  return current
}

export function openDialog(next: Exclude<DialogState, null>): void {
  current = next
}

export function closeDialog(): void {
  current = null
}
