import { mock } from 'bun:test'
import { describeFileHistory } from './test-helpers/history-suite'
import { capacitorFs, MemoryFs } from './test-helpers/memory-fs'

const memory = new MemoryFs()
mock.module('@capacitor/filesystem', () => capacitorFs(memory))

const { CapacitorFileSystemAdapter } = await import('./capacitor-fs')

describeFileHistory('phone version history', memory, 'Pencilt', () => new CapacitorFileSystemAdapter('Pencilt'))
