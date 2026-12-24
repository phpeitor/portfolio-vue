<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { transitions } from "../../../animations";
import { t } from "../../../i18n/utils/translate";
import Social from "../../../components/Social.vue";
import Button from "../../../components/Button.vue";
import { getWhatsAppUrl } from "../../../content/contact";
import { social } from "../../../content/social";

const EMAIL = social.find((s) => s.name === "mail")!.url.replace("mailto:", "");
const copied = ref(false);
let copiedTimer = 0;

// Copies the address; if the browser refuses, the mail app opens instead.
const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(EMAIL);
    copied.value = true;
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => (copied.value = false), 2400);
  } catch {
    window.location.href = `mailto:${EMAIL}`;
  }
};

const contactElement = ref<HTMLElement | null>(null);

onMounted(() => {
  if (contactElement.value) {
    transitions.contact.setup(contactElement.value);
  }
});

onUnmounted(() => {
  window.clearTimeout(copiedTimer);
  transitions.contact.destroy();
});
</script>

<template>
  <div class="contact grid" ref="contactElement">
    <div class="contact-content">
      <h2 class="contact-title" v-html="t('lets-work-together')"></h2>
      <p class="contact-lead">{{ t("contact-lead") }}</p>
      <div class="contact-actions">
        <Button
          variant="accent"
          size="lg"
          renderAs="a"
          :href="getWhatsAppUrl()"
          target="_blank"
          rel="noopener noreferrer"
          data-hoversound="hover"
          ><span class="contact-long">{{ t("contact-whatsapp") }}</span
          ><span class="contact-short">WhatsApp</span></Button
        >
        <Button variant="theme" size="lg" class="contact-copy" data-hoversound="hover" @click="copyEmail">
          <span>{{ copied ? t("contact-copied") : t("contact-copy-email") }}</span>
          <svg v-if="copied" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </Button>
        <span class="contact-status" role="status">{{ copied ? `${t("contact-copied")}: ${EMAIL}` : "" }}</span>
        <Social class="contact-social" variant="background" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.contact {
  width: 100%;
  max-width: calc(var(--svw) * 100);
  overflow: hidden;
  min-height: calc(var(--lvh) * 100);
  padding: var(--space-outer);
  padding-top: var(--space-lg);

  // The footer sits below this section, so at the end of the page the section's top
  // is that far above the viewport: push the copy down by the same amount, or the
  // title ends up under the header.
  @include mixins.mq("md") {
    padding-top: calc(var(--space-xxl) + var(--contact-bottom, 0px));
  }

  &-content {
    position: relative;
    padding-top: var(--space-md);
    grid-column: 1 / 13;
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
    // Lets the title size against this column (cqi), see below.
    container-type: inline-size;

    @include mixins.mq("sm") {
      grid-column: 1 / 8;
    }

    @include mixins.mq("md") {
      gap: var(--space-xl);
      grid-column: 1 / 6;
      padding-top: var(--space-lg);
    }

    @include mixins.mq("lg") {
      grid-column: 2 / 7;
    }
  }

  &-lead {
    max-width: 44ch;

    // Phones and short screens: the avatar and the elephant stand right under the copy.
    @media (max-width: 839px), (max-height: 959px) {
      display: none;
    }

    font-size: var(--font-size-lg);
    line-height: 1.5;
    font-weight: 500;
    color: var(--color-text-300);
    text-wrap: pretty;
  }

  &-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
  }

  &-short {
    display: none;
  }

  // Short desktop screens: button and icons share one row above the elephant.
  @media (min-width: 840px) and (max-height: 959px) {
    &-long {
      display: none;
    }

    &-short {
      display: inline;
    }
  }

  &-social {
    @include mixins.mq("lg") {
      margin-left: var(--space-xs);
    }
  }

  &-copy {
    gap: 8px;

    @media (max-width: 839px), (max-height: 959px) {
      display: none; // the mail icon is right there
    }

    svg {
      width: 18px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  }

  &-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  // Capped at 16cqi so the longest word ("Trabajemos" is ~5.6em wide) always fits
  // the column; without it, at 1024/1280 px the last letter wrapped to its own line.
  &-title {
    font-weight: 900;
    letter-spacing: 0.02em;
    overflow-wrap: normal;
    font-size: min(var(--font-size-title-md), 16cqi);

    @include mixins.mq("sm") {
      font-size: min(var(--font-size-title-lg), 16cqi);
    }

    @include mixins.mq("xl") {
      font-size: min(var(--font-size-title-xl), 16cqi);
    }
  }
}

// Phones in landscape: a small title in the free top-left corner; the camera also
// slides the scene to the right there (three/core/camera.ts) so nothing sits under it.
@media (orientation: landscape) and (max-height: 500px) {
  .contact {
    padding-top: calc(60px + var(--contact-bottom, 0px));

    &-content {
      padding-top: 0;
      gap: var(--space-sm);
    }

    &-title {
      font-size: 28px;
    }

    &-lead {
      display: none;
    }
  }
}
</style>
