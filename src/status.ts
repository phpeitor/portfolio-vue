import { createApp } from "vue";
import "./assets/styles/index.scss";
import StatusPage from "./features/status/StatusPage.vue";

import type { StatusCode } from "./features/status/status-scene";

// Entry of 404.html and 403.html, which nginx serves with their real status code.
// They don't load the home page or its models.
const root = document.querySelector<HTMLElement>("#app")!;
createApp(StatusPage, { code: root.dataset.code as StatusCode }).mount(root);
