<script setup lang="ts">
import { computed, ref, onMounted, watchEffect } from "vue";
import gsap from "gsap";
import Notch from "../../../components/Notch.vue";
import { openLightbox, type LightboxItem } from "../../../composables/useLightbox";
import { t } from "../../../i18n/utils/translate";
import { prefersReducedMotion } from "../../../utils/motion";

const wrapperRef = ref<HTMLDivElement | null>(null);
const mediaRef = ref<HTMLVideoElement | HTMLImageElement | null>(null);
const mediaContentRef = ref<HTMLDivElement | null>(null);
const parallaxRef = ref<HTMLElement | null>(null);
const isMounted = ref(false);

export interface Props {
  type: "image" | "video";
  src: string;
  alt?: string;
  caption?: string;
  index: number;
}

const props = defineProps<Props>();

const wrapperClasses = computed(() => {
  return {
    "project-media": true,
    "project-media-zoomable": props.type === "image",
  };
});

// The picture is a little bigger than its frame, so it can drift inside it.
const REST_SCALE = 1.08;

watchEffect(async (onInvalidate) => {
  if (!wrapperRef.value) {
    return;
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: wrapperRef.value,
      start: "top bottom",
      end: "bottom bottom",
      toggleActions: "play none none reset",
    },
  });
  tl.fromTo(
    mediaContentRef.value,
    { scale: 0.86, clipPath: "inset(18% 6% 18% 6% round 16px)" },
    { scale: 1, clipPath: "inset(0% 0% 0% 0% round 16px)", duration: 0.9, ease: "expo.out" },
    0,
  );
  tl.fromTo(mediaRef.value, { scale: 1.3 }, { scale: REST_SCALE, duration: 1.1, ease: "expo.out" }, 0);

  // Parallax: the picture moves slower than the page.
  const drift = prefersReducedMotion.value
    ? null
    : gsap.fromTo(
        parallaxRef.value,
        { yPercent: -3.5 },
        {
          yPercent: 3.5,
          ease: "none",
          scrollTrigger: { trigger: wrapperRef.value, start: "top bottom", end: "bottom top", scrub: true },
        },
      );

  onInvalidate(() => {
    tl.kill();
    drift?.scrollTrigger?.kill();
    drift?.kill();
    gsap.set(mediaContentRef.value, { scale: 1, clipPath: "none" });
    gsap.set(mediaRef.value, { scale: 1 });
    gsap.set(parallaxRef.value, { yPercent: 0 });
  });
});

onMounted(async () => {
  isMounted.value = true;
});

// Leans towards the pointer, with a glare that follows it.
const tilt = (event: PointerEvent) => {
  if (event.pointerType !== "mouse" || prefersReducedMotion.value) return;
  const el = event.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  el.style.setProperty("--tilt-x", `${(y - 0.5) * -5}deg`);
  el.style.setProperty("--tilt-y", `${(x - 0.5) * 7}deg`);
  el.style.setProperty("--glare-x", `${x * 100}%`);
  el.style.setProperty("--glare-y", `${y * 100}%`);
};
const untilt = (event: PointerEvent) => {
  const el = event.currentTarget as HTMLElement;
  el.style.setProperty("--tilt-x", "0deg");
  el.style.setProperty("--tilt-y", "0deg");
};

// Opens the viewer with every picture of the page, starting at this one.
const enlarge = (event: MouseEvent) => {
  const buttons = [...document.querySelectorAll<HTMLElement>("[data-lightbox-src]")];
  const items: LightboxItem[] = buttons.map((button) => ({
    src: button.dataset.lightboxSrc!,
    alt: button.dataset.lightboxAlt ?? "",
    caption: button.dataset.lightboxCaption ?? "",
    thumb: button,
  }));
  const index = buttons.indexOf(event.currentTarget as HTMLElement);
  if (index !== -1) openLightbox(items, index);
};
</script>

<template>
  <div :class="wrapperClasses" ref="wrapperRef" @pointermove="tilt" @pointerleave="untilt">
    <div class="project-media-content" ref="mediaContentRef">
      <button
        v-if="props.type === 'image'"
        type="button"
        class="project-media-frame"
        :aria-label="`${t('lightbox-open')}${props.caption ? `: ${props.caption}` : ''}`"
        :data-lightbox-src="props.src"
        :data-lightbox-alt="props.alt ?? ''"
        :data-lightbox-caption="props.caption ?? ''"
        data-hoversound="hover"
        @click="enlarge"
      >
        <span class="project-media-parallax" ref="parallaxRef">
          <img
            :src="props.src"
            :alt="props.alt"
            loading="lazy"
            class="project-media-image"
            ref="mediaRef"
            draggable="false"
          />
        </span>
        <span class="project-media-glare" aria-hidden="true"></span>
        <span class="project-media-expand" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>
        </span>
      </button>
      <video
        v-else
        :src="props.src"
        autoplay
        muted
        loop
        playsinline
        preload="metadata"
        class="project-media-video"
        ref="mediaRef"
      >
        <source :src="props.src" type="video/mp4" />
      </video>
    </div>
    <div class="project-media-caption" v-if="props.caption">
      <Notch class="project-media-caption-notch project-media-caption-notch-left" />
      <Notch class="project-media-caption-notch project-media-caption-notch-top" />
      <p class="project-media-caption-copy">{{ props.caption }}</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.project-media {
  width: 100%;
  height: 100%;
  grid-column: 1 / 13;
  max-width: 900px;
  justify-self: center;
  position: relative;
  aspect-ratio: 16 / 9;
  transform: perspective(1200px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg));
  transition: transform 0.4s var(--ease-power2-out);

  &-frame {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: zoom-in;

    &:focus-visible {
      outline: 3px solid var(--color-orange-400);
      outline-offset: -3px;
    }
  }

  &-parallax {
    display: block;
    width: 100%;
    height: 100%;
    will-change: transform;
  }

  &-glare {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      420px circle at var(--glare-x, 50%) var(--glare-y, 0%),
      rgba(255, 255, 255, 0.22),
      transparent 65%
    );
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
  }

  &-expand {
    position: absolute;
    top: 12px;
    right: 12px;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--color-orange-400);
    color: #fff;
    opacity: 0.92;
    transform: scale(0.9);
    transition:
      opacity 0.2s ease,
      transform 0.3s var(--ease-power2-out);
    pointer-events: none;

    svg {
      width: 18px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    // With a mouse it only shows while pointing at the picture.
    @include mixins.hover {
      opacity: 0;
      transform: scale(0.6);
    }
  }

  @include mixins.hover {
    &:hover &-glare {
      opacity: 1;
    }

    &:hover &-expand,
    &-frame:focus-visible &-expand {
      opacity: 1;
      transform: scale(1);
    }

    &-zoomable:hover &-content {
      box-shadow: 0 28px 60px -24px rgba(0, 0, 0, 0.55);
    }
  }

  @include mixins.mq("md") {
    grid-column: 2 / 12;
  }

  @include mixins.mq("lg") {
    grid-column: 3 / 11;
  }

  &-caption {
    position: absolute;
    bottom: -1px;
    right: -1px;
    background-color: var(--color-background-400);
    padding: var(--space-xxs) var(--space-sm);
    border-radius: var(--radius-md) 0 0 0;

    @include mixins.mq("md") {
      padding: var(--space-xxs) var(--space-sm);
    }

    @include mixins.mq("lg") {
      padding: var(--space-xs) var(--space-md);
      border-radius: var(--radius-lg) 0 0 0;
    }

    &-notch {
      position: absolute;
      color: var(--color-background-400);
      --icon-color: var(--color-background-400);
      width: var(--radius-md);

      @include mixins.mq("md") {
        width: var(--radius-lg);
      }

      &-left {
        left: 0;
        bottom: 0;
        transform: translate(-100%, 0) scale(-1) rotate(90deg);
      }

      &-top {
        top: 0;
        right: 0;
        transform: translate(0, -100%) scale(-1) rotate(90deg);
      }
    }

    &-copy {
      font-size: var(--font-size-sm);
      font-weight: 700;

      @include mixins.mq("md") {
        font-size: var(--font-size-md);
      }
    }
  }

  &-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &-content {
    overflow: hidden;
    border-radius: var(--radius-lg);
    background-color: var(--color-background-300);
    width: 100%;
    height: 100%;
    transition: box-shadow 0.4s ease;
  }
}
</style>
