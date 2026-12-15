<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, watchEffect } from "vue";
import Button from "../../components/Button.vue";
import LangSwitch from "../../components/LangSwitch.vue";
import Logo from "../../components/Logo.vue";
import { getWhatsAppUrl } from "../../content/contact";
import { statusCopy, statusLabels } from "../../content/status";
import { useTranslations } from "../../i18n/composables/useTranslations";
import { locale } from "../../i18n/store";
import { prefersReducedMotion } from "../../utils/motion";

import type { StatusCode, StatusScene } from "./status-scene";

// Full-screen 404 and 403. The number is a small 3D scene (status-scene.ts, loaded on
// its own); until it is ready, and without WebGL, the same number stands as plain type.

const props = defineProps<{ code: StatusCode }>();

useTranslations();

const PROJECTS = [
  { slug: "cotix360", title: "Cotix360" },
  { slug: "xintra", title: "Xintra" },
  { slug: "elephpant", title: "Elephpant" },
  { slug: "motherday", title: "MotherDay" },
  { slug: "kindervianney", title: "KinderVianney" },
];

const canvasRef = ref<HTMLCanvasElement | null>(null);
const slotRef = ref<HTMLElement | null>(null);
const live = ref(false);
const solved = ref(false);
const touch = window.matchMedia("(hover: none)").matches;

const lang = computed(() => (locale.value === "es" ? "es" : "en"));
const copy = computed(() => statusCopy[props.code]);
const hint = computed(() =>
  solved.value ? copy.value.solved[lang.value] : copy.value[touch ? "hintTouch" : "hintMouse"][lang.value],
);

const address = (() => {
  let path = window.location.pathname;
  try {
    path = decodeURI(path);
  } catch {
    // Malformed escapes: show it as it came.
  }
  return path.length > 48 ? `${path.slice(0, 48)}…` : path;
})();

watchEffect(() => {
  document.documentElement.lang = lang.value;
  document.title = `${copy.value.docTitle[lang.value]} · Alejandro Montalván`;
});

let scene: StatusScene | null = null;
let observer: ResizeObserver | null = null;
let unmounted = false;

const syncRunning = () => (document.hidden ? scene?.stop() : scene?.start());

const buildScene = async () => {
  scene?.dispose();
  scene = null;
  solved.value = false;
  try {
    const { createStatusScene } = await import("./status-scene");
    if (unmounted || !canvasRef.value || !slotRef.value) return;
    scene = createStatusScene({
      canvas: canvasRef.value,
      slot: slotRef.value,
      code: props.code,
      still: prefersReducedMotion.value,
      onReady: () => (live.value = true),
      onSolved: (value) => (solved.value = value),
    });
    syncRunning();
  } catch {
    live.value = false; // the plain number stays up
  }
};

onMounted(() => {
  document.documentElement.classList.add("status-root");
  void buildScene();
  observer = new ResizeObserver(() => scene?.resize());
  observer.observe(canvasRef.value!);
  observer.observe(slotRef.value!);
  document.addEventListener("visibilitychange", syncRunning);
});

watch(prefersReducedMotion, buildScene);

onUnmounted(() => {
  unmounted = true;
  observer?.disconnect();
  document.removeEventListener("visibilitychange", syncRunning);
  document.documentElement.classList.remove("status-root");
  scene?.dispose();
});

const cheer = {
  onPointerenter: () => scene?.setActive(true),
  onPointerleave: () => scene?.setActive(false),
  onFocus: () => scene?.setActive(true),
  onBlur: () => scene?.setActive(false),
};
</script>

<template>
  <main class="status" :class="[`status-${props.code}`, { 'status-live': live }]">
    <canvas ref="canvasRef" class="status-canvas" aria-hidden="true"></canvas>

    <header class="status-header">
      <a href="/" class="status-logo" :aria-label="statusLabels.home[lang]"><Logo /></a>
      <LangSwitch />
    </header>

    <div ref="slotRef" class="status-slot" aria-hidden="true">
      <span class="status-number">{{ props.code }}</span>
    </div>

    <div class="status-content">
      <div class="status-copy">
        <p class="status-banner">Error {{ props.code }}</p>
        <h1 class="status-title">{{ copy.title[lang] }}</h1>
        <p class="status-body">
          <template v-if="props.code === '404'">
            {{ statusLabels.nothingAt[lang] }} <code class="status-address">{{ address }}</code
            >.
          </template>
          {{ copy.body[lang] }}
        </p>
      </div>

      <div class="status-actions">
        <div class="status-buttons">
          <Button renderAs="a" href="/" variant="accent" size="lg" v-bind="cheer">{{ statusLabels.home[lang] }}</Button>
          <Button
            v-if="props.code === '403'"
            renderAs="a"
            :href="getWhatsAppUrl()"
            target="_blank"
            rel="noopener noreferrer"
            variant="border"
            size="lg"
            class="status-secondary"
            >{{ statusLabels.contact[lang] }}</Button
          >
        </div>
        <nav v-if="props.code === '404'" class="status-projects" :aria-label="statusLabels.projects[lang]">
          <span class="status-projects-label">{{ statusLabels.projects[lang] }}</span>
          <a v-for="p in PROJECTS" :key="p.slug" :href="`/project/${p.slug}`" class="status-project">{{ p.title }}</a>
        </nav>
      </div>

      <p v-if="live && !prefersReducedMotion" class="status-hint" aria-live="polite">{{ hint }}</p>
    </div>
  </main>
</template>

<style lang="scss">
html.status-root {
  overflow-y: auto !important;
}
</style>

<style scoped lang="scss">
.status {
  --status-muted: var(--color-text-300);
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  min-height: calc(var(--svh) * 100);
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 62%, #fffaf2 0%, var(--color-beige-400) 45%, var(--color-beige-600) 100%);
  color: var(--color-text-400);
  user-select: none;
  touch-action: pan-y; // sideways drags guide the elephant

  &-403 {
    --status-muted: #b9d9f5;
    --icon-color: var(--color-white-400);
    --color-focus: var(--color-white-400);
    --color-hover: var(--color-white-400);
    --color-hover-text: var(--color-dark-blue-400);
    background: radial-gradient(ellipse at 50% 48%, #0a5fb4 0%, var(--color-dark-blue-500) 46%, #011444 100%);
    color: var(--color-white-400);
  }

  &-canvas {
    position: absolute;
    inset: 0;
    z-index: -1;
    width: 100%;
    height: 100%;
    opacity: 0;
    transition: opacity 0.4s ease;
  }

  &-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px var(--space-outer) 0;

    @include mixins.mq("md") {
      padding-top: 24px;
    }
  }

  &-logo {
    border-radius: var(--radius-sm);

    svg {
      width: 40px;
      height: 44px;
    }

    &:focus-visible {
      outline: 2px solid var(--color-focus, var(--color-orange-400));
      outline-offset: 4px;
    }
  }

  &-403 &-banner {
    background: var(--color-orange-400);
    color: var(--color-black-400);
  }

  &-slot {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    max-width: 1280px;
    min-height: 200px;
    margin: 0 auto;
  }

  &-number {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: clamp(8rem, 30vw, 22rem);
    line-height: 1;
    letter-spacing: -0.04em;
    transition: opacity 0.3s ease;
  }

  &-live &-canvas {
    opacity: 1;
  }

  &-live &-number {
    opacity: 0;
  }

  &-content {
    display: grid;
    gap: 20px;
    width: 100%;
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 var(--space-outer) 22px;

    @include mixins.mq("md") {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: end;
      column-gap: var(--space-xxxl);
      padding-bottom: 32px;
    }
  }

  &-banner {
    width: fit-content;
    margin: 0 0 12px 2px;
    padding: 3px 10px;
    transform: rotate(-3deg);
    background: #263c70;
    color: var(--color-white-400);
    font-family: var(--font-mono);
    font-weight: 700;
    font-size: var(--font-size-title-xxs);
    text-transform: uppercase;
  }

  &-title {
    font-family: var(--font-display);
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1;
    font-size: clamp(2.2rem, 5.4vw, 4.75rem);
    text-wrap: balance;
  }

  &-body {
    margin-top: 14px;
    max-width: 54ch;
    font-size: var(--font-size-lg);
    line-height: 1.45;
    color: var(--status-muted);
  }

  &-address {
    font-family: var(--font-mono);
    font-size: 0.9em;
    color: var(--color-text-400);
    overflow-wrap: anywhere;
    user-select: text;
  }

  &-actions {
    display: flex;
    flex-direction: column;
    gap: 16px;

    @include mixins.mq("md") {
      max-width: 400px;
    }
  }

  &-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  &-secondary {
    color: var(--color-white-400);
    border-color: rgba(255, 255, 255, 0.45);

    @include mixins.hover {
      &:hover {
        color: var(--color-dark-blue-400);
      }
    }
  }

  &-projects {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 18px;

    &-label {
      width: 100%;
      font-size: var(--font-size-sm);
      color: var(--status-muted);
    }
  }

  &-project {
    padding: 7px 0;
    font-weight: 700;
    text-decoration: underline;
    text-decoration-color: var(--color-orange-400);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;

    @include mixins.hover {
      &:hover {
        text-decoration-thickness: 4px;
      }
    }

    &:focus-visible {
      outline: 2px solid var(--color-orange-400);
      outline-offset: 2px;
      border-radius: var(--radius-sm);
    }
  }

  &-hint {
    font-size: var(--font-size-sm);
    line-height: 1.4;
    color: var(--status-muted);

    @include mixins.mq("md") {
      grid-column: 1 / -1;
    }
  }
}

// Small phones: everything on one screen.
@media (max-width: 479px) and (max-height: 700px) {
  .status {
    &-slot {
      min-height: 170px;
    }

    &-content {
      gap: 12px;
      padding-bottom: 14px;
    }

    &-banner {
      display: none;
    }

    &-title {
      font-size: 1.9rem;
    }

    &-body {
      margin-top: 8px;
      font-size: var(--font-size-md);
    }

    &-actions {
      gap: 10px;
    }
  }
}

// Phones in landscape: the number keeps the left half, the text takes the right.
@media (orientation: landscape) and (max-height: 500px) {
  .status {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);

    &-header {
      grid-column: 1 / -1;
    }

    &-content {
      grid-template-columns: minmax(0, 1fr);
      align-content: center;
      gap: 12px;
      padding-bottom: 14px;
    }

    &-title {
      font-size: 1.9rem;
    }

    &-body {
      margin-top: 8px;
      font-size: var(--font-size-md);
    }

    &-banner {
      display: none;
    }
  }
}
</style>
