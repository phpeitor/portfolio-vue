import { createApp } from "vue";
import "./assets/styles/index.scss";
import "./assets/styles/no-webgl.css";
import App from "./App.vue";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { projectSlugToId } from "./content/projects";

gsap.registerPlugin(ScrollTrigger);

// "/project/xintra/" is the same page as "/project/xintra".
const path = window.location.pathname.replace(/(.)\/+$/, "$1");
if (path !== window.location.pathname) {
  window.history.replaceState(null, "", path + window.location.search + window.location.hash);
}

const slug = path.match(/^\/project\/([^/]+)$/)?.[1];
const exists = path === "/" || path === "/index.html" || (slug !== undefined && slug in projectSlugToId);

if (exists) {
  createApp(App).mount("#app");
} else {
  // nginx answers unknown addresses with 404.html; this covers the dev server and any
  // host that sends everything to index.html.
  void import("./features/status/StatusPage.vue").then(({ default: StatusPage }) => {
    document.body.classList.remove("is-loading");
    document.querySelector(".preloader")?.remove();
    createApp(StatusPage, { code: "404" }).mount("#app");
  });
}
