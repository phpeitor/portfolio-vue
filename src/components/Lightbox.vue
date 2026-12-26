<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from "vue";
import gsap from "gsap";
import { lightbox } from "../composables/useLightbox";
import { lenis } from "../composables/useScroll";
import { t } from "../i18n/utils/translate";
import { prefersReducedMotion } from "../utils/motion";

// Full-screen viewer for the project pictures. The picture grows out of its thumbnail
// and goes back into it; arrows, keys and swipes move through the page's pictures.

const imageRef = ref<HTMLImageElement | null>(null);
const backdropRef = ref<HTMLElement | null>(null);
const chromeRef = ref<HTMLElement | null>(null);
const closeRef = ref<HTMLButtonElement | null>(null);
const rendered = ref(false); // stays true while the closing animation runs
let returnFocus: HTMLElement | null = null;
let busy = false;

const item = computed(() => lightbox.items[lightbox.index]);
const many = computed(() => lightbox.items.length > 1);

// Offset and scale that put the big picture exactly over a thumbnail.
const fromThumb = (thumb: HTMLElement) => {
  const image = imageRef.value;
  if (!image) return null;
  const a = thumb.getBoundingClientRect();
  const b = image.getBoundingClientRect();
  if (!a.width || !b.width) return null;
  const inView = a.bottom > 0 && a.top < window.innerHeight;
  if (!inView) return null;
  return {
    x: a.left + a.width / 2 - (b.left + b.width / 2),
    y: a.top + a.height / 2 - (b.top + b.height / 2),
    scale: Math.max(a.width / b.width, a.height / b.height),
  };
};

// Waits for the picture and gives the stylesheet its proportions, so it can be sized to
// fill the screen (up to 1.5 times its own size, beyond that it would look soft).
const whenLoaded = async (image: HTMLImageElement) => {
  if (!(image.complete && image.naturalWidth)) await image.decode().catch(() => undefined);
  if (!image.naturalWidth) return;
  image.style.setProperty("--ratio", String(image.naturalWidth / image.naturalHeight));
  image.style.setProperty("--max", `${image.naturalWidth * 1.5}px`);
};

watch(
  () => lightbox.open,
  async (open) => {
    if (open) {
      returnFocus = document.activeElement as HTMLElement | null;
      rendered.value = true;
      lenis.value?.stop();
      document.addEventListener("keydown", onKey);
      await nextTick();
      closeRef.value?.focus({ preventScroll: true });
      if (prefersReducedMotion.value || !imageRef.value) return;
      gsap.set(imageRef.value, { opacity: 0 });
      gsap.fromTo(backdropRef.value, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" });
      gsap.fromTo(chromeRef.value, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.25 });
      await whenLoaded(imageRef.value);
      const start = item.value ? fromThumb(item.value.thumb) : null;
      gsap.fromTo(
        imageRef.value,
        { ...(start ?? { x: 0, y: 24, scale: 0.94 }), opacity: 1, borderRadius: start ? 16 / start.scale : 12 },
        { x: 0, y: 0, scale: 1, borderRadius: 12, duration: 0.6, ease: "expo.out" },
      );
    } else if (rendered.value) {
      document.removeEventListener("keydown", onKey);
      const done = () => {
        rendered.value = false;
        lenis.value?.start();
        returnFocus?.focus({ preventScroll: true });
      };
      if (prefersReducedMotion.value || !imageRef.value) return done();
      const end = item.value ? fromThumb(item.value.thumb) : null;
      gsap.to(chromeRef.value, { opacity: 0, duration: 0.15 });
      gsap.to(backdropRef.value, { opacity: 0, duration: 0.4, ease: "power2.inOut" });
      gsap.to(imageRef.value, {
        ...(end ?? { y: 24, scale: 0.94, opacity: 0 }),
        borderRadius: end ? 16 / end.scale : 12,
        duration: 0.42,
        ease: "power3.inOut",
        onComplete: done,
      });
    }
  },
);

const close = () => (lightbox.open = false);

const go = async (step: number) => {
  if (!many.value || busy) return;
  const image = imageRef.value;
  const next = (lightbox.index + step + lightbox.items.length) % lightbox.items.length;
  if (!image || prefersReducedMotion.value) {
    lightbox.index = next;
    return;
  }
  busy = true;
  await gsap.to(image, { x: -step * 60, opacity: 0, duration: 0.18, ease: "power2.in" });
  lightbox.index = next;
  await nextTick();
  await whenLoaded(image);
  await gsap.fromTo(image, { x: step * 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3, ease: "power3.out" });
  busy = false;
};

function onKey(event: KeyboardEvent) {
  if (event.key === "Escape") close();
  else if (event.key === "ArrowRight") void go(1);
  else if (event.key === "ArrowLeft") void go(-1);
  else if (event.key === "Tab") {
    // Keeps the focus inside the viewer.
    const controls = [...(chromeRef.value?.querySelectorAll<HTMLElement>("button") ?? [])];
    if (!controls.length) return;
    const first = controls[0]!;
    const last = controls[controls.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

// Swipe sideways to change picture, down to close.
let downX = 0;
let downY = 0;
const onDown = (event: PointerEvent) => {
  downX = event.clientX;
  downY = event.clientY;
};
const onUp = (event: PointerEvent) => {
  const dx = event.clientX - downX;
  const dy = event.clientY - downY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) void go(dx < 0 ? 1 : -1);
  else if (dy > 80 && Math.abs(dy) > Math.abs(dx)) close();
  else if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && event.target === event.currentTarget) close();
};

onUnmounted(() => {
  document.removeEventListener("keydown", onKey);
  if (rendered.value) lenis.value?.start();
  lightbox.open = false;
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="rendered && item"
      class="lightbox"
      role="dialog"
      aria-modal="true"
      :aria-label="item.caption || item.alt || t('lightbox-image')"
      @wheel.prevent
      @touchmove.prevent
    >
      <div ref="backdropRef" class="lightbox-backdrop"></div>
      <div class="lightbox-stage" @pointerdown="onDown" @pointerup="onUp">
        <img ref="imageRef" class="lightbox-image" :src="item.src" :alt="item.alt" draggable="false" />
      </div>
      <div ref="chromeRef" class="lightbox-chrome">
        <button ref="closeRef" class="lightbox-button lightbox-close" :aria-label="t('lightbox-close')" @click="close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <template v-if="many">
          <button class="lightbox-button lightbox-prev" :aria-label="t('lightbox-prev')" @click="go(-1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button class="lightbox-button lightbox-next" :aria-label="t('lightbox-next')" @click="go(1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </template>
        <p class="lightbox-caption" aria-live="polite">
          <span v-if="item.caption">{{ item.caption }}</span>
          <span v-if="many" class="lightbox-count">{{ lightbox.index + 1 }} / {{ lightbox.items.length }}</span>
        </p>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
.lightbox {
  position: fixed;
  inset: 0;
  z-index: var(--z-index-modal);
  color: #fff6e8;

  &-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(14, 12, 9, 0.9);
    backdrop-filter: blur(10px);
  }

  &-stage {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 64px 16px 72px;
    touch-action: none;
    cursor: zoom-out;

    @include mixins.mq("md") {
      padding: 56px 96px 80px;
    }
  }

  &-image {
    // As wide as the stage allows, without growing taller than it.
    width: min(100%, var(--max, 100%), calc((var(--lvh) * 100 - 136px) * var(--ratio, 1.7778)));
    height: auto;
    max-height: 100%;
    border-radius: 12px;
    box-shadow: 0 30px 80px -20px rgba(0, 0, 0, 0.7);
    user-select: none;
    cursor: default;
    will-change: transform;
  }

  &-chrome {
    position: absolute;
    inset: 0;
    pointer-events: none;

    > * {
      pointer-events: auto;
    }
  }

  &-button {
    position: absolute;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border: 0;
    border-radius: 50%;
    background: rgba(255, 246, 232, 0.12);
    color: inherit;
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      transform 0.2s var(--ease-power2-out);

    svg {
      width: 22px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    @include mixins.hover {
      &:hover {
        background: var(--color-orange-400);
        transform: scale(1.08);
      }
    }

    &:focus-visible {
      outline: 2px solid var(--color-orange-400);
      outline-offset: 3px;
    }
  }

  &-close {
    top: 12px;
    right: 12px;

    @include mixins.mq("md") {
      top: 20px;
      right: 24px;
    }
  }

  &-prev,
  &-next {
    bottom: 12px;

    @include mixins.mq("md") {
      top: 50%;
      bottom: auto;
      margin-top: -24px;
    }
  }

  &-prev {
    left: 12px;

    @include mixins.mq("md") {
      left: 24px;
    }
  }

  &-next {
    right: 12px;

    @include mixins.mq("md") {
      right: 24px;
    }
  }

  &-caption {
    position: absolute;
    left: 72px;
    right: 72px;
    bottom: 24px;
    display: flex;
    justify-content: center;
    align-items: baseline;
    gap: 12px;
    font-weight: 700;
    text-align: center;
    pointer-events: none;

    @include mixins.mq("md") {
      bottom: 28px;
      font-size: var(--font-size-lg);
    }
  }

  &-count {
    font-family: var(--font-mono);
    font-weight: 400;
    font-size: var(--font-size-sm);
    opacity: 0.7;
    font-variant-numeric: tabular-nums;
  }
}
</style>
