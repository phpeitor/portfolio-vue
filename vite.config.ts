import { defineConfig, type Plugin } from "vite";
import vue from "@vitejs/plugin-vue";
import glsl from "vite-plugin-glsl";
import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

// Must match the keys of projectSlugToId (src/content/projects/index.ts).
const PROJECT_SLUGS = ["cotix360", "xintra", "elephpant", "motherday", "kindervianney"];

// Writes dist/project/<slug>/index.html, so the web server knows which addresses exist
// and can answer the rest with a real 404 instead of the home page.
const projectPages = (): Plugin => ({
  name: "project-pages",
  apply: "build",
  writeBundle({ dir }) {
    for (const slug of PROJECT_SLUGS) {
      mkdirSync(resolve(dir!, "project", slug), { recursive: true });
      copyFileSync(resolve(dir!, "index.html"), resolve(dir!, "project", slug, "index.html"));
    }
  },
});

export default defineConfig({
  plugins: [
    vue(),
    projectPages(),
    glsl({
      include: ["**/*.glsl", "**/*.vert", "**/*.frag"],
      defaultExtension: "glsl",
      warnDuplicatedImports: false,
    }),
  ],
  server: {
    port: 3000,
    strictPort: true,
    host: true,
  },
  resolve: {
    extensions: [".js", ".jsx", ".ts", ".tsx", ".json", ".ogg", ".wav", ".glsl", ".ktx2", ".obj"],
  },
  assetsInclude: ["**/*.svg", "**/*.gltf", "**/*.glb", "**/*.png", "**/*.jpg", "**/*.ktx2", "**/*.obj", "**/*.mtl"],
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "/src/assets/styles/mixins.scss";`,
      },
    },
  },
  build: {
    outDir: "./dist",
    sourcemap: false,
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: ["index.html", "404.html", "403.html"],
      output: {
        inlineDynamicImports: false,
        // Libraries change far less often than the app: in their own files they stay
        // cached across deploys and download in parallel with the app code.
        manualChunks(id) {
          if (id.includes("node_modules/three")) return "three";
          if (/node_modules\/(gsap|lenis|howler|vue|@vue)\//.test(id)) return "vendor";
        },
        assetFileNames: "assets/[hash].[ext]",
        entryFileNames: "chunks/[name]-[hash].js",
        chunkFileNames: "chunks/[hash].js",
      },
    },
  },
});
