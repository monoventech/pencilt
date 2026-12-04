import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { plugin } from 'bun'
import { compileModule } from 'svelte/compiler'

GlobalRegistrator.register()

const transpiler = new Bun.Transpiler({ loader: 'ts' })

plugin({
  name: 'svelte-modules',
  setup(build) {
    build.onLoad({ filter: /\.svelte\.ts$/ }, async ({ path }) => {
      const js = transpiler.transformSync(await Bun.file(path).text())
      return { contents: compileModule(js, { filename: path, generate: 'client' }).js.code, loader: 'js' }
    })
  }
})
