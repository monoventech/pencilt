import { $ } from 'bun'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')
const { version } = JSON.parse(readFileSync(join(root, '../desktop/package.json'), 'utf8')) as { version: string }

if (!existsSync(join(root, '../web/build/index.html'))) {
  throw new Error('Build the web app first: bun run build:web')
}

if (!existsSync(join(root, 'android'))) await $`bunx cap add android`.cwd(root)
if (process.platform === 'darwin' && !existsSync(join(root, 'ios'))) await $`bunx cap add ios`.cwd(root)

const paper = '#fefcf8'
const night = '#111316'
await $`bunx @capacitor/assets generate --ios --android --iconBackgroundColor ${paper} --iconBackgroundColorDark ${night} --splashBackgroundColor ${paper} --splashBackgroundColorDark ${night}`.cwd(
  root
)

const [major = 0, minor = 0, patch = 0] = version.split('.').map((part) => Number.parseInt(part, 10) || 0)
const versionCode = major * 10_000 + minor * 100 + patch
const gradle = join(root, 'android/app/build.gradle')
if (existsSync(gradle)) {
  const text = readFileSync(gradle, 'utf8')
    .replace(/versionCode \d+/, `versionCode ${versionCode}`)
    .replace(/versionName "[^"]*"/, `versionName "${version}"`)
  writeFileSync(gradle, text)
}

const plist = join(root, 'ios/App/App.xcodeproj/project.pbxproj')
if (existsSync(plist)) {
  const text = readFileSync(plist, 'utf8')
    .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
    .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${versionCode};`)
  writeFileSync(plist, text)
}

console.log(`Prepared the native projects for Pencilt ${version} (${versionCode}).`)
