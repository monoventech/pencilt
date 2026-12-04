import { mock } from 'bun:test'
import { describeFileHistory } from './test-helpers/history-suite'
import { MemoryFs, tauriFs } from './test-helpers/memory-fs'

const memory = new MemoryFs()
mock.module('@tauri-apps/plugin-fs', () => tauriFs(memory))

const { TauriFileSystemAdapter } = await import('./tauri-fs')

describeFileHistory('desktop version history', memory, '/notes', () => new TauriFileSystemAdapter('/notes'))
