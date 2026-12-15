import { createApp } from "vue";
import "./assets/styles/index.scss";
import "./assets/styles/no-webgl.css";
import App from "./App.vue";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

createApp(App).mount("#app");
