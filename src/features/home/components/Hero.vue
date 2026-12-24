<script setup lang="ts">
import { ref, watch } from "vue";
import gsap from "gsap";
import Button from "../../../components/Button.vue";
import Banner from "../../../components/Banner.vue";
import { preloaderVisible } from "../../../composables/usePreloader";
import { lenis } from "../../../composables/useScroll";
import { getWhatsAppUrl } from "../../../content/contact";
import { t } from "../../../i18n/utils/translate";
import { prefersReducedMotion } from "../../../utils/motion";

const PHP_SINCE = 2012;
const years = new Date().getFullYear() - PHP_SINCE;
const metaRef = ref<HTMLElement | null>(null);

const goToProjects = () => {
  if (lenis.value) lenis.value.scrollTo("#projects");
  else document.querySelector("#projects")?.scrollIntoView();
};

// The lead and the actions come in after the name's banner.
watch(
  [preloaderVisible, metaRef],
  ([loading, meta]) => {
    if (loading || !meta || prefersReducedMotion.value) return;
    gsap.fromTo(
      meta.children,
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", stagger: 0.09, delay: 0.55 },
    );
  },
  { immediate: true },
);
</script>

<template>
  <div class="hero">
    <div class="hero-content grid">
      <div class="hero-content-inner" id="hero-content-inner">
        <div class="hero-content-copys">
          <h1 class="hero-title">Alejandro<br />Montalván</h1>
          <Banner class="hero-banner" :copy="t('job-title')" v-if="!preloaderVisible" animated />
        </div>
        <div class="hero-meta" ref="metaRef">
          <p class="hero-lead">{{ t("hero-lead", { years: String(years) }) }}</p>
          <div class="hero-actions">
            <Button variant="accent" data-hoversound="hover" @click="goToProjects">{{ t("hero-cta-projects") }}</Button>
            <Button
              variant="theme"
              renderAs="a"
              :href="getWhatsAppUrl()"
              target="_blank"
              rel="noopener noreferrer"
              data-hoversound="hover"
              >{{ t("hero-cta-talk") }}</Button
            >
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.hero {
  max-height: calc(var(--lvh) * 100);
  height: calc(var(--lvh) * 100);
  width: 100%;
  display: flex;
  position: relative;
  overflow: hidden;

  &-content {
    align-items: center;
    justify-content: center;
    height: 46%;

    @include mixins.landscape {
      height: 100%;

      @include mixins.mq("md") {
        padding-bottom: 30%;
      }

      @include mixins.mq("lg") {
        padding-bottom: 5%;
      }
    }

    &-inner {
      transform-origin: center center;
      grid-column: 1 / 13;
      gap: var(--space-xxl);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: fit-content;
      text-align: center;
      position: relative;
      left: 50%;
      transform: translateX(-50%);

      @include mixins.landscape {
        left: 0;
        transform: translateX(0);
        grid-column: 2 / 13;
        width: fit-content;
        align-items: flex-start;
        text-align: left;
      }
    }

    &-copys {
      position: relative; // the banner hangs from the name, not from the whole block
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);

      @include mixins.mq("md") {
        gap: var(--space-md);
      }
    }

    &-button {
      width: fit-content;
    }
  }

  &-meta {
    // Small portrait phones and phones in landscape: the desk needs all the room.
    @media (orientation: portrait) and (max-width: 479px), (orientation: landscape) and (max-height: 500px) {
      display: none !important;
    }

    display: flex;
    flex-direction: column;
    gap: var(--space-md);
    max-width: min(30rem, calc(var(--svw) * 100 - 2 * var(--space-outer)));
    align-items: center;
    // Clears the banner that hangs below the name.
    margin-top: 34px;

    @include mixins.landscape {
      align-items: flex-start;
    }

    @include mixins.mq("lg") {
      margin-top: 40px;
    }
  }

  &-lead {
    font-size: var(--font-size-md);
    line-height: 1.5;
    font-weight: 500;
    color: var(--color-text-300);
    text-wrap: pretty;

    @include mixins.mq("lg") {
      font-size: var(--font-size-lg);
    }
  }

  &-actions {
    display: flex;
    justify-content: center;

    // Portrait phones and tablets: the desk fills the lower half, keep it clear.
    @media (orientation: portrait) and (max-width: 839px) {
      display: none;
    }

    @include mixins.landscape {
      justify-content: flex-start;
    }

    flex-wrap: wrap;
    gap: var(--space-sm);
  }

  &-title {
    font-family: var(--font-display);
    font-weight: 700;
    letter-spacing: -0.04em;
    font-size: var(--font-size-title-lg);

    @include mixins.landscape {
      font-size: var(--font-size-title-lg);
    }

    @include mixins.landscape-large {
      @include mixins.mq("sm") {
        font-size: var(--font-size-title-xl);
      }

      @include mixins.mq("xl") {
        font-size: var(--font-size-title-xxl);
      }
    }
  }

  &-banner {
    position: absolute;
    bottom: 0;
    right: -16px;
    z-index: 10;
    white-space: nowrap; // two lines would cover the name (seen at 1024×1366)
    transform: rotate(-5deg) translate(0, 118%);

    @include mixins.mq("sm") {
      right: -24px;
      transform: rotate(-5deg) translate(0, 70%);
    }

    @include mixins.mq("lg") {
      right: -32px;
      transform: rotate(-5deg) translate(0, 80%);
    }

    // Portrait tablets and phones in landscape: the name is small next to the banner,
    // so the banner hangs fully below it instead of covering its lower half.
    @media (orientation: portrait) and (min-width: 480px), (orientation: landscape) and (max-height: 500px) {
      transform: rotate(-5deg) translate(0, 108%);
    }
  }
}
</style>
