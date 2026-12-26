<script setup lang="ts">
import Link from "../../../components/Link.vue";
import Notch from "../../../components/Notch.vue";
import ArrowRightLong from "../../../components/icons/ArrowRightLong.vue";
import gsap from "gsap";
import { computed, onMounted, onUnmounted, ref } from "vue";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ButtonRound from "../../../components/ButtonRound.vue";
import { t } from "../../../i18n/utils/translate";
import { social } from "../../../content/social";
import Plus from "../../../components/icons/Plus.vue";
import Tag from "../../../components/Tag.vue";
import { projectModules, projectSlugToId } from "../../../content/projects";
import { locale } from "../../../i18n/store";

import type { ProjectPreview } from "../../../content/types";

const tlRef = ref<gsap.core.Timeline | null>(null);
const wrapperRef = ref<HTMLDivElement | null>(null);
const imageRef = ref<HTMLImageElement | null>(null);

const props = defineProps<{
  preview?: ProjectPreview;
}>();

// The stack comes from the project page itself, so the card never disagrees with it.
const tags = computed(() => {
  const slug = props.preview?.slug as keyof typeof projectSlugToId | undefined;
  if (!slug) return [];
  const modules = projectModules[(locale.value ?? "es") as keyof typeof projectModules];
  return modules?.[projectSlugToId[slug]]?.default?.tags ?? [];
});

// A wave runs through the picture when the pointer comes in: an SVG displacement
// filter whose strength rises and falls. The filter is only attached while it moves.
const uid = Math.random().toString(36).slice(2, 8);
const displacementRef = ref<SVGFEDisplacementMapElement | null>(null);
const turbulenceRef = ref<SVGFETurbulenceElement | null>(null);
let ripple: gsap.core.Timeline | null = null;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

const wave = (event: PointerEvent) => {
  const image = imageRef.value;
  const map = displacementRef.value;
  const noise = turbulenceRef.value;
  if (event.pointerType !== "mouse" || reduced.matches || !image || !map || !noise) return;
  ripple?.kill();
  const state = { strength: 0, frequency: 0.022 };
  const apply = () => {
    map.setAttribute("scale", String(state.strength));
    noise.setAttribute("baseFrequency", `${state.frequency} ${state.frequency * 1.6}`);
  };
  image.style.filter = `url(#wave-${uid})`;
  ripple = gsap
    .timeline({
      onUpdate: apply,
      onComplete: () => {
        image.style.filter = "";
      },
    })
    .to(state, { strength: 32, duration: 0.22, ease: "power2.out" })
    .to(state, { strength: 0, duration: 0.85, ease: "power3.out" })
    .to(state, { frequency: 0.006, duration: 1.07, ease: "power2.out" }, 0);
};

// Tilts the picture a little towards the pointer.
const tilt = (event: PointerEvent) => {
  const el = event.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--tilt-x", `${((event.clientY - rect.top) / rect.height - 0.5) * -6}deg`);
  el.style.setProperty("--tilt-y", `${((event.clientX - rect.left) / rect.width - 0.5) * 8}deg`);
  el.style.setProperty("--glare-x", `${((event.clientX - rect.left) / rect.width) * 100}%`);
};
const untilt = (event: PointerEvent) => {
  const el = event.currentTarget as HTMLElement;
  el.style.setProperty("--tilt-x", "0deg");
  el.style.setProperty("--tilt-y", "0deg");
};

onMounted(async () => {
  if (!wrapperRef.value || ScrollTrigger.isInViewport(wrapperRef.value)) {
    return;
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: wrapperRef.value,
      start: "top bottom",
    },
  });
  tl.fromTo(wrapperRef.value, { scale: 0.86, y: 40 }, { scale: 1, y: 0, duration: 0.9, ease: "expo.out" }, 0);
  tl.fromTo(imageRef.value, { scale: 1.35 }, { scale: 1, duration: 1.2, ease: "expo.out" }, 0);

  tlRef.value = tl;
});

onUnmounted(() => {
  ripple?.kill();
  if (tlRef.value) {
    tlRef.value.kill();
    tlRef.value = null;
  }
});
</script>

<template>
  <Link
    class="preview-card children-unclickable"
    :to="`/project/${props.preview.slug}`"
    :aria-label="t('switch-to-project', { project: props.preview.title })"
    data-cursor="arrow"
    data-sound="click"
    data-hoversound="hover"
    v-if="props.preview"
    @pointerenter="wave"
    @pointermove="tilt"
    @pointerleave="untilt"
  >
    <div class="preview-card-top" ref="wrapperRef">
      <div class="preview-card-image-wrapper">
        <div class="preview-card-image-container">
          <img :src="props.preview.thumbnail" :alt="props.preview.title" class="preview-card-image" ref="imageRef" />
        </div>
        <svg class="preview-card-filter" aria-hidden="true">
          <filter :id="`wave-${uid}`" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence ref="turbulenceRef" type="fractalNoise" baseFrequency="0.02 0.03" numOctaves="2" seed="3" />
            <feDisplacementMap ref="displacementRef" in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      </div>
      <div class="preview-card-overlay">
        <div class="preview-card-edge">
          <ButtonRound class="preview-card-button" variant="accent" renderAs="div">
            <ArrowRightLong class="preview-card-button-arrow" />
          </ButtonRound>
        </div>
        <Notch class="preview-card-notch preview-card-notch-left" />
        <Notch class="preview-card-notch preview-card-notch-right" />
      </div>
    </div>
    <div class="preview-card-content">
      <div class="preview-card-copys">
        <h3 class="preview-card-title">{{ props.preview.title }}</h3>
        <p class="preview-card-description">{{ props.preview.description }}</p>
      </div>
      <ul v-if="tags.length" class="preview-card-tags" :aria-label="t('stack')">
        <li v-for="tag in tags" :key="tag"><Tag :variant="tag" /></li>
      </ul>
    </div>
  </Link>

  <Link
    v-else
    class="preview-card children-unclickable"
    data-cursor="arrow-external"
    data-hoversound="hover"
    external
    :href="social[0].url"
  >
    <div class="preview-card-top preview-card-top-empty">
      <Plus class="preview-card-top-empty-icon" />
    </div>
    <div class="preview-card-content">
      <div class="preview-card-copys">
        <h3 class="preview-card-title">{{ t("start-a-new-project") }}</h3>
      </div>
    </div>
  </Link>
</template>

<style scoped lang="scss">
.preview-card {
  --hover: 0;
  position: relative;
  border-radius: var(--radius-xl);
  z-index: var(--z-index-layout);

  &::after {
    content: "";
    position: absolute;
    top: -8px;
    left: -8px;
    width: calc(100% + 16px);
    height: calc(100% + 16px);
    background-color: var(--color-grayscale-400);
    border-radius: var(--radius-xl);
    z-index: -1;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.1s ease-in-out;
  }

  @include mixins.hover {
    &:hover {
      --hover: 1;

      &::after {
        opacity: 1;
      }
    }
  }

  &-content {
    display: flex;
    flex-direction: column;
    gap: var(--space-sm);
    padding-top: var(--space-xs);
  }

  &-filter {
    position: absolute;
    width: 0;
    height: 0;
  }

  &-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  &-overlay {
    @include mixins.hover {
      display: none;
    }
  }

  &-notch {
    position: absolute;
    color: var(--color-beige-400);
    --icon-color: var(--color-beige-400);
    transform: scale(-1) rotate(90deg);
    height: var(--radius-lg);

    &-left {
      bottom: 0;
      right: 50px;
    }

    &-right {
      bottom: 50px;
      right: 0;
    }
  }

  &-edge {
    position: absolute;
    bottom: -1px;
    right: -1px;
    background-color: var(--color-beige-400);
    padding-left: 6px;
    padding-top: 6px;
    border-radius: 32px 0 0 0;
    padding-right: 1px;
    padding-bottom: 1px;
  }

  &-button {
    &-arrow {
      transition: transform 0.1s ease-in-out;
      width: 100%;
      transform: rotate(calc(var(--hover) * -45deg));
    }
  }

  &-image {
    width: 100%;
    height: 100%;
    object-fit: cover;

    &-container {
      transition: transform 0.5s var(--ease-power2-out);
      transform: scale(calc(1 + var(--hover) * 0.05));
      aspect-ratio: 16/9;
    }

    &-wrapper {
      position: relative;
      border-radius: var(--radius-lg);
      overflow: hidden;
      background-color: var(--color-beige-500);
      transform: perspective(900px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg));
      transition: transform 0.35s var(--ease-power2-out), box-shadow 0.35s ease;
      box-shadow: 0 calc(var(--hover) * 18px) calc(var(--hover) * 40px) -16px rgba(45, 42, 36, 0.45);

      // Soft glare that follows the pointer.
      &::after {
        content: "";
        position: absolute;
        inset: 0;
        background: radial-gradient(
          circle at var(--glare-x, 50%) 0%,
          rgba(255, 255, 255, calc(var(--hover) * 0.28)),
          transparent 60%
        );
        pointer-events: none;
      }

      @media (prefers-reduced-motion: reduce) {
        transform: none;
      }
    }
  }

  &-top {
    position: relative;
    width: 100%;
    aspect-ratio: 16/9;

    &-empty {
      border: 4px dashed var(--color-grayscale-500);
      border-radius: var(--radius-lg);
      background-color: var(--color-grayscale-400);
      display: flex;
      align-items: center;
      justify-content: center;

      &-icon {
        width: var(--icon-size-lg);
        color: var(--color-text-300);
        --icon-color: var(--color-text-300);
        --stroke-width: 4px;
      }
    }
  }

  &-copys {
    display: flex;
    flex-direction: column;
  }

  &-title {
    font-size: var(--font-size-title-xs);
    font-weight: 700;
    color: var(--color-text-400);
  }

  &-description {
    font-size: var(--font-size-md);
    color: var(--color-text-300);
    font-weight: 500;
  }
}
</style>
