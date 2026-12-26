import { reactive } from "vue";

// Shared state of the image viewer (components/Lightbox.vue). A project picture opens
// it with every picture of the page, so the arrows can move through them.

export interface LightboxItem {
  src: string;
  alt: string;
  caption: string;
  thumb: HTMLElement; // where it flies from, and back to
}

export const lightbox = reactive({
  open: false,
  index: 0,
  items: [] as LightboxItem[],
});

export const openLightbox = (items: LightboxItem[], index: number) => {
  lightbox.items = items;
  lightbox.index = index;
  lightbox.open = true;
};
