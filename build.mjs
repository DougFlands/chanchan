import { build } from "esbuild"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

// No external scripts, models or CDN required at runtime.
await build({
  absWorkingDir: fileURLToPath(new URL(".", import.meta.url)),
  entryPoints: ["scene/realm.js"],
  outfile: "public/realm.js",
  format: "esm",
  target: "es2022",
  bundle: true,
  minify: true,
  legalComments: "inline",
  banner: {
    js:
      "/*!\n" +
      readFileSync(new URL("./node_modules/three/LICENSE", import.meta.url), "utf8") +
      "*/",
  },
  plugins: [
    {
      name: "share-roster",
      setup(b) {
        b.onResolve({ filter: /public\/units\.js$/ }, () => ({
          path: "./units.js",
          external: true,
        }))
      },
    },
  ],
})
