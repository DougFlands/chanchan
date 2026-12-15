import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { build } from "esbuild"

const read = (name) => readFileSync("public/" + name, "utf8")
const { outputFiles } = await build({
  entryPoints: ["public/client.js"],
  inject: ["./practice.js"],
  plugins: [
    {
      name: "scene-sources",
      setup(b) {
        b.onResolve({ filter: /^\.\/realm\.js$/ }, () => ({ path: resolve("scene/realm.js") }))
      },
    },
  ],
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  legalComments: "inline",
  banner: { js: "/*!\n" + readFileSync("node_modules/three/LICENSE", "utf8") + "*/" },
  write: false,
})
const styles = (read("style.css") + "\n" + read("scene.css")).replace(
  /url\(([\w-]+\.png)\)/g,
  (_, file) =>
    "url(data:image/png;base64," + readFileSync("public/" + file).toString("base64") + ")",
)
const page = read("index.html")
  .replace(/<link rel="(?:stylesheet|preload)"[^>]+>/g, "")
  .replace("</head>", () => "<style>" + styles + "</style></head>")
  .replace(
    '<script type="module" src="/client.js"></script>',
    () => "<script>" + outputFiles[0].text + "</script>",
  )
const file = process.argv[2] || "Star-Isles-3D.html"
writeFileSync(file, page)
console.log("Wrote", file)
