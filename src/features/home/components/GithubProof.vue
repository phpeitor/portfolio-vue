<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import gsap from "gsap";
import Banner from "../../../components/Banner.vue";
import Link from "../../../components/Link.vue";
import Github from "../../../components/icons/Github.vue";
import { t } from "../../../i18n/utils/translate";
import { locale } from "../../../i18n/store";
import { prefersReducedMotion } from "../../../utils/motion";
import github from "../../../content/github.json";

// "Open source" section: the public GitHub profile in numbers, from a snapshot
// (scripts/github-snapshot.mjs) so the page never waits for, or depends on, the API.

const PHP_SINCE = 2012; // first version on the timeline above

const rootRef = ref<HTMLElement | null>(null);
const narrow = ref(false);

const lang = computed(() => (locale.value === "es" ? "es" : "en"));
const numberFormat = computed(() => new Intl.NumberFormat(lang.value === "es" ? "es-PE" : "en-US"));
const dateFormat = computed(
  () => new Intl.DateTimeFormat(lang.value === "es" ? "es-PE" : "en-US", { day: "numeric", month: "short" }),
);

const stats = computed(() => [
  { value: new Date().getFullYear() - PHP_SINCE, suffix: "+", label: t("gh-years") },
  { value: github.contributions, suffix: "", label: t("gh-contributions") },
  { value: github.publicRepos, suffix: "", label: t("gh-repos") },
  { value: github.stars, suffix: "", label: t("gh-stars") },
]);

// Levels like GitHub's: quartiles of the days with activity.
const levels = (() => {
  const active = github.weeks.flatMap((w) => w.days).filter((n) => n > 0).sort((a, b) => a - b);
  const at = (q: number) => active[Math.floor((active.length - 1) * q)] ?? 1;
  return [at(0.25), at(0.5), at(0.75)];
})();
const level = (n: number) => (n === 0 ? 0 : n <= levels[0]! ? 1 : n <= levels[1]! ? 2 : n <= levels[2]! ? 3 : 4);

// Phones get the last half year, so the cells stay big enough to read.
const weeks = computed(() => (narrow.value ? github.weeks.slice(-26) : github.weeks));
const cells = computed(() =>
  weeks.value.flatMap((week, x) =>
    week.days.map((count, y) => {
      const date = new Date(`${week.start}T12:00:00`);
      date.setDate(date.getDate() + y);
      return { key: `${x}-${y}`, x, y, count, level: level(count), date };
    }),
  ),
);
const months = computed(() => {
  const labels: { x: number; label: string }[] = [];
  let previous = -1;
  weeks.value.forEach((week, x) => {
    const month = new Date(`${week.start}T12:00:00`).getMonth();
    if (month !== previous && x < weeks.value.length - 2) {
      labels.push({
        x,
        label: new Intl.DateTimeFormat(lang.value === "es" ? "es-PE" : "en-US", { month: "short" }).format(
          new Date(`${week.start}T12:00:00`),
        ),
      });
      previous = month;
    }
  });
  return labels.filter((m, i) => i === 0 || m.x - labels[i - 1]!.x >= 3);
});
const cellTitle = (cell: { count: number; date: Date }) =>
  t(cell.count === 1 ? "gh-day-one" : "gh-day", {
    count: numberFormat.value.format(cell.count),
    date: dateFormat.value.format(cell.date),
  });

const calendarLabel = computed(() =>
  t("gh-calendar-label", {
    count: numberFormat.value.format(github.contributions),
    login: github.login,
  }),
);

const repoBlurb = (name: string, fallback: string) => {
  const key = `gh-repo-${name}`;
  return t(key) || fallback;
};

let context: gsap.Context | null = null;
let media: MediaQueryList | null = null;
const onMedia = () => (narrow.value = !!media?.matches);

const animate = () => {
  context?.revert();
  if (!rootRef.value || prefersReducedMotion.value) return;
  context = gsap.context(() => {
    const root = rootRef.value!;
    const trigger = { trigger: root.querySelector(".gh-stats"), start: "top 85%", once: true };
    root.querySelectorAll<HTMLElement>("[data-count]").forEach((el, i) => {
      const target = Number(el.dataset.count);
      const counter = { value: 0 };
      gsap.to(counter, {
        value: target,
        duration: 1.4,
        delay: i * 0.08,
        ease: "power3.out",
        scrollTrigger: trigger,
        onUpdate: () => (el.textContent = numberFormat.value.format(Math.round(counter.value))),
      });
    });
    gsap.from(".gh-cell", {
      scale: 0,
      opacity: 0,
      duration: 0.35,
      ease: "back.out(2)",
      stagger: { each: 0.004, from: "start", grid: [7, weeks.value.length], axis: "x" },
      scrollTrigger: { trigger: root.querySelector(".gh-calendar"), start: "top 85%", once: true },
    });
    gsap.from(".gh-language-bar span", {
      scaleX: 0,
      transformOrigin: "left center",
      duration: 0.9,
      ease: "power3.out",
      stagger: 0.07,
      scrollTrigger: { trigger: root.querySelector(".gh-languages"), start: "top 90%", once: true },
    });
    gsap.from(".gh-repo", {
      y: 24,
      opacity: 0,
      duration: 0.6,
      ease: "power3.out",
      stagger: 0.08,
      scrollTrigger: { trigger: root.querySelector(".gh-repos"), start: "top 90%", once: true },
    });
  }, rootRef.value);
};

onMounted(() => {
  media = window.matchMedia("(max-width: 839px)");
  onMedia();
  media.addEventListener("change", onMedia);
  void nextTick(animate);
});

watch([narrow, prefersReducedMotion], () => void nextTick(animate));

onUnmounted(() => {
  media?.removeEventListener("change", onMedia);
  context?.revert();
});

// A light that follows the pointer over each repository card.
const spot = (event: PointerEvent) => {
  const el = event.currentTarget as HTMLElement;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
  el.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
};
</script>

<template>
  <section ref="rootRef" class="gh" :aria-labelledby="'gh-title'">
    <div class="grid">
      <header class="gh-head">
        <div class="gh-head-title">
          <Banner class="gh-banner" :copy="t('gh-banner')" size="sm" animated />
          <h2 id="gh-title" class="gh-title">{{ t("gh-title") }}</h2>
        </div>
        <p class="gh-lead">{{ t("gh-lead") }}</p>
      </header>

      <dl class="gh-stats">
        <div v-for="stat in stats" :key="stat.label" class="gh-stat">
          <dt class="gh-stat-label">{{ stat.label }}</dt>
          <dd class="gh-stat-value">
            <span :data-count="stat.value">{{ numberFormat.format(stat.value) }}</span
            >{{ stat.suffix }}
          </dd>
        </div>
      </dl>

      <figure class="gh-calendar">
        <div class="gh-calendar-scroll">
          <div class="gh-months" aria-hidden="true" :style="{ '--weeks': weeks.length }">
            <span v-for="m in months" :key="m.x" :style="{ gridColumn: m.x + 1 }">{{ m.label }}</span>
          </div>
          <div class="gh-cells" role="img" :aria-label="calendarLabel" :style="{ '--weeks': weeks.length }">
            <span
              v-for="cell in cells"
              :key="cell.key"
              class="gh-cell"
              :class="`gh-level-${cell.level}`"
              :style="{ gridColumn: cell.x + 1, gridRow: cell.y + 1 }"
              :title="cellTitle(cell)"
            ></span>
          </div>
        </div>
        <figcaption class="gh-calendar-caption">
          <span>{{ narrow ? t("gh-calendar-half") : t("gh-calendar-year") }}</span>
          <span class="gh-legend" aria-hidden="true">
            {{ t("gh-less") }}
            <i v-for="n in 5" :key="n" class="gh-cell" :class="`gh-level-${n - 1}`"></i>
            {{ t("gh-more") }}
          </span>
        </figcaption>
      </figure>

      <div class="gh-languages">
        <h3 class="gh-subtitle">{{ t("gh-languages") }}</h3>
        <div class="gh-language-bar" aria-hidden="true">
          <span
            v-for="l in github.languages"
            :key="l.name"
            :style="{ flexGrow: l.share, background: l.color }"
          ></span>
        </div>
        <ul class="gh-language-list">
          <li v-for="l in github.languages" :key="l.name">
            <i :style="{ background: l.color }"></i>
            {{ l.name === "other" ? t("gh-other") : l.name }}
            <span>{{ (l.share * 100).toFixed(1) }}%</span>
          </li>
        </ul>
        <Link external :href="github.url" class="gh-profile" data-cursor="arrow-external" data-hoversound="hover">
          <Github class="gh-profile-icon" />
          <span>{{ t("gh-profile") }}</span>
          <span class="gh-profile-login">@{{ github.login }}</span>
        </Link>
      </div>

      <ul class="gh-repos">
        <li v-for="repo in github.repos" :key="repo.name">
          <Link
            external
            :href="repo.url"
            class="gh-repo"
            data-cursor="arrow-external"
            data-hoversound="hover"
            @pointermove="spot"
          >
            <span class="gh-repo-name">{{ repo.name }}</span>
            <span class="gh-repo-description">{{ repoBlurb(repo.name, repo.description) }}</span>
            <span class="gh-repo-meta">
              <span v-if="repo.language" class="gh-repo-language">
                <i :style="{ background: repo.language.color }"></i>{{ repo.language.name }}
              </span>
              <span class="gh-repo-stars">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"
                  />
                </svg>
                <span class="sr-only">{{ t("gh-stars") }}:</span>{{ numberFormat.format(repo.stars) }}
              </span>
            </span>
          </Link>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped lang="scss">
.gh {
  --gh-bg: #15130f;
  --gh-card: #1f1c17;
  --gh-line: rgba(255, 246, 232, 0.1);
  --gh-muted: #b4ab9c;
  position: relative;
  z-index: var(--z-index-layout);
  padding: 96px var(--space-outer) calc(96px + var(--radius-xxl));
  background:
    radial-gradient(ellipse 60% 50% at 85% 0%, rgba(255, 132, 0, 0.14), transparent 70%),
    radial-gradient(ellipse 50% 40% at 0% 100%, rgba(136, 146, 191, 0.12), transparent 70%), var(--gh-bg);
  color: #fff6e8;
  border-radius: var(--radius-xxl) var(--radius-xxl) 0 0;

  @include mixins.mq("md") {
    padding-top: 128px;
  }

  .grid {
    row-gap: var(--space-xl);

    @include mixins.mq("md") {
      row-gap: var(--space-xxl);
    }
  }

  &-head {
    grid-column: 1 / 13;
    display: grid;
    gap: var(--space-lg);

    @include mixins.mq("md") {
      grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr);
      align-items: end;
    }

    @include mixins.mq("lg") {
      grid-column: 2 / 12;
    }

    &-title {
      position: relative;
      padding-top: var(--space-md);
    }
  }

  &-banner {
    position: absolute;
    top: 0;
    left: -8px;
    transform: translate(0, -20%) rotate(-4deg);
  }

  &-title {
    font-weight: 900;
    letter-spacing: 0.02em;
    font-size: var(--font-size-title-md);
    line-height: var(--line-height-title);
    text-wrap: balance;

    @include mixins.mq("sm") {
      font-size: var(--font-size-title-lg);
    }

    @include mixins.mq("xl") {
      font-size: var(--font-size-title-xl);
    }
  }

  &-lead {
    max-width: 46ch;
    font-size: var(--font-size-lg);
    line-height: 1.5;
    color: var(--gh-muted);
  }

  &-stats {
    grid-column: 1 / 13;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-top: 1px solid var(--gh-line);

    @include mixins.mq("md") {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    @include mixins.mq("lg") {
      grid-column: 2 / 12;
    }
  }

  &-stat {
    display: flex;
    flex-direction: column-reverse;
    gap: 6px;
    padding: var(--space-lg) var(--space-md) var(--space-lg) 0;
    border-bottom: 1px solid var(--gh-line);

    @include mixins.mq("md") {
      border-bottom: 0;
      padding-right: var(--space-lg);

      & + & {
        padding-left: var(--space-lg);
        border-left: 1px solid var(--gh-line);
      }
    }

    &-value {
      font-family: var(--font-display);
      font-weight: 700;
      font-size: clamp(2.4rem, 5vw, 4.25rem);
      line-height: 1;
      letter-spacing: -0.04em;
      font-variant-numeric: tabular-nums;
      color: #fff;
    }

    &-label {
      font-family: var(--font-mono);
      font-size: var(--font-size-xs);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--gh-muted);
    }
  }

  &-calendar {
    grid-column: 1 / 13;
    margin: 0;
    padding: var(--space-lg);
    background: var(--gh-card);
    border: 1px solid var(--gh-line);
    border-radius: var(--radius-xl);

    @include mixins.mq("lg") {
      grid-column: 2 / 12;
    }

    &-scroll {
      display: grid;
      gap: 6px;
    }

    &-caption {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-sm) var(--space-lg);
      justify-content: space-between;
      margin-top: var(--space-md);
      font-family: var(--font-mono);
      font-size: var(--font-size-xs);
      color: var(--gh-muted);
    }
  }

  &-months,
  &-cells {
    display: grid;
    grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
    column-gap: clamp(2px, 0.35vw, 4px);
  }

  &-months {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--gh-muted);
    text-transform: capitalize;

    span {
      white-space: nowrap;
    }
  }

  &-cells {
    grid-template-rows: repeat(7, auto);
    row-gap: clamp(2px, 0.35vw, 4px);
  }

  &-cell {
    display: block;
    aspect-ratio: 1;
    border-radius: 3px;
    background: rgba(255, 246, 232, 0.07);
  }

  &-level-1 {
    background: #5a3006;
  }

  &-level-2 {
    background: #9c4e00;
  }

  &-level-3 {
    background: #e07400;
  }

  &-level-4 {
    background: #ffa640;
    box-shadow: 0 0 8px rgba(255, 140, 0, 0.55);
  }

  &-legend {
    display: inline-flex;
    align-items: center;
    gap: 4px;

    .gh-cell {
      width: 11px;
    }
  }

  &-languages {
    grid-column: 1 / 13;
    display: flex;
    flex-direction: column;
    gap: var(--space-md);

    @include mixins.mq("md") {
      grid-column: 1 / 6;
    }

    @include mixins.mq("lg") {
      grid-column: 2 / 6;
    }
  }

  &-subtitle {
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--gh-muted);
  }

  &-language-bar {
    display: flex;
    gap: 3px;
    height: 10px;

    span {
      border-radius: 4px;
    }
  }

  &-language-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px var(--space-md);
    font-size: var(--font-size-sm);

    li {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    i {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      flex: none;
    }

    span {
      margin-left: auto;
      font-family: var(--font-mono);
      font-size: var(--font-size-xs);
      color: var(--gh-muted);
    }
  }

  &-profile {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    width: fit-content;
    margin-top: var(--space-sm);
    padding: 12px 20px;
    border-radius: 100px;
    background: #fff6e8;
    color: #15130f;
    font-weight: 700;
    transition:
      transform 0.25s var(--ease-power2-out),
      background-color 0.2s ease;
    --icon-color: #15130f;

    &-icon {
      width: 20px;
    }

    &-login {
      font-family: var(--font-mono);
      font-weight: 400;
      font-size: var(--font-size-sm);
      opacity: 0.6;
    }

    @include mixins.hover {
      &:hover {
        transform: translateY(-2px);
        background: var(--color-orange-400);
      }
    }

    &:focus-visible {
      outline: 2px solid var(--color-orange-400);
      outline-offset: 3px;
    }
  }

  &-repos {
    grid-column: 1 / 13;
    display: grid;
    gap: var(--space-sm);

    @include mixins.mq("sm") {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @include mixins.mq("md") {
      grid-column: 6 / 13;
    }

    @include mixins.mq("lg") {
      grid-column: 7 / 12;
    }
  }

  &-repo {
    --spot-x: 50%;
    --spot-y: 0%;
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    height: 100%;
    padding: var(--space-md) var(--space-md) var(--space-sm);
    background:
      radial-gradient(260px circle at var(--spot-x) var(--spot-y), rgba(255, 132, 0, 0.16), transparent 70%),
      var(--gh-card);
    border: 1px solid var(--gh-line);
    border-radius: var(--radius-lg);
    transition:
      border-color 0.2s ease,
      transform 0.25s var(--ease-power2-out);

    @include mixins.hover {
      &:hover {
        border-color: rgba(255, 132, 0, 0.55);
        transform: translateY(-3px);
      }
    }

    &:focus-visible {
      outline: 2px solid var(--color-orange-400);
      outline-offset: 3px;
    }

    &-name {
      font-family: var(--font-mono);
      font-weight: 700;
      font-size: var(--font-size-md);
      color: #fff;
      overflow-wrap: anywhere;
    }

    &-description {
      flex: 1;
      font-size: var(--font-size-sm);
      line-height: 1.45;
      color: var(--gh-muted);
    }

    &-meta {
      display: flex;
      justify-content: space-between;
      gap: var(--space-sm);
      font-family: var(--font-mono);
      font-size: var(--font-size-xs);
      color: var(--gh-muted);
    }

    &-language {
      display: inline-flex;
      align-items: center;
      gap: 6px;

      i {
        width: 9px;
        height: 9px;
        border-radius: 50%;
      }
    }

    &-stars {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #ffc46b;

      svg {
        width: 13px;
        fill: currentColor;
      }
    }
  }
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
