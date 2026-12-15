import { camera } from "./core/camera";
import { renderer } from "./core/renderer";
import { objects } from "./objects";
import { renderTarget } from "./core/renderTarget";
import { threeSizes } from "./utils/sizes";
import { resources } from "../utils/resources";
import { raycast } from "./utils/raycast";

let canvas: HTMLCanvasElement | null = null;

const init = (_canvas: HTMLCanvasElement) => {
  canvas = _canvas;

  resources.once("ready", () => {
    threeSizes.init(_canvas);
    camera.init();
    renderTarget.init();
    // No WebGL (blocked by policy, old GPU, context limit): keep the page usable with
    // static pictures of the scenes instead (assets/styles/no-webgl.css).
    try {
      renderer.init(canvas);
    } catch (error) {
      console.warn("WebGL unavailable, using the static fallback.", error);
      document.documentElement.classList.add("no-webgl");
      return;
    }

    objects.init();
    raycast.init();
  });
};

const destroy = () => {
  threeSizes.destroy();
  renderTarget.destroy();
  renderer.destroy();
  objects.destroy();
  camera.destroy();
  canvas = null;
};

export const three = { init, destroy };
