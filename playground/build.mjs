import { build } from "vite";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
const require = createRequire(import.meta.url);
const sources = new Set();
const sourceIndex = {
  name: "tideglass-source-index",
  generateBundle() {
    for (const id of this.getModuleIds()) {
      if (!id.startsWith("\0")) sources.add(resolve(id.split("?")[0]));
    }
    for (const path of this.getWatchFiles()) {
      if (path.endsWith(".css")) sources.add(resolve(path));
    }
  },
};

for (const [templateName, entry] of [
  ["index.html", "gallery"],
  ["showcase.html", "showcase"],
  ["about.html", "about"],
]) {
  const { output } = await build({
    plugins: [sourceIndex],
    build: {
      write: false,
      cssCodeSplit: false,
      modulePreload: false,
      rollupOptions: {
        input: "src/" + entry + ".js",
        output: { format: "iife", inlineDynamicImports: true },
      },
    },
  });
  const js = output.find((item) => item.type === "chunk").code;
  const css = output.find((item) => item.fileName.endsWith(".css")).source;
  const licenses = [await readFile("../LICENSE", "utf8"), await readFile("src/NexIM-lens-LICENSE.txt", "utf8")];
  for (const name of ["react", "react-dom", "scheduler", "vue"]) {
    const folder = dirname(
      require.resolve(name + "/package.json", {
        paths: [dirname(require.resolve("react-dom")), process.cwd()],
      }),
    );
    licenses.push(name + "\n" + (await readFile(join(folder, "LICENSE"), "utf8")));
  }
  const template = await readFile(templateName, "utf8");
  const page = template
    .replace("</head>", () => "<style>" + css + "</style></head>")
    .replace(
      /<script type="module".*?<\/script>/,
      () => "<script>" + js.replace(/<\/script/gi, "<\\/script") + "</script>",
    )
    .replace(
      "</body>",
      () => '<script type="text/plain" id="licenses">\n' + licenses.join("\n") + "\n</script></body>",
    );
  await mkdir("dist", { recursive: true });
  await writeFile("dist/" + templateName, page);
}

const orphans = (await readdir("src", { recursive: true, withFileTypes: true }))
  .filter((item) => item.isFile() && !/\.(md|txt)$/.test(item.name))
  .map((item) => join(item.parentPath, item.name))
  .filter((path) => !sources.has(resolve(path)));
if (orphans.length) throw Error("Unreferenced playground files: " + orphans.join(", "));
