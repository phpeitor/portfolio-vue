import thumbnailCubeWar from "../../../assets/thumbnails/xintra.jpg";
import thumbnailQuibbo from "../../../assets/thumbnails/elephpant.jpg";
//import thumbnailParticles from "../../../assets/thumbnails/particles.webp";
import thumbnailPokedex from "../../../assets/thumbnails/kindervianney.jpg";
import thumbnailSharkie from "../../../assets/thumbnails/motherday.jpg";
import thumbnailStreakon from "../../../assets/thumbnails/cotix360.jpg";

import type { ProjectPreview } from "../../types";

export default [
  {
    title: "Cotix360",
    slug: "cotix360",
    thumbnail: thumbnailStreakon,
    description: "Quotation management app",
  },
  {
    title: "Xintra",
    slug: "xintra",
    thumbnail: thumbnailCubeWar,
    description: "Ticketing web app",
  },
  {
    title: "Elephpant",
    slug: "elephpant",
    thumbnail: thumbnailQuibbo,
    description: "Multiplayer gaming platform",
  },
  {
    title: "MotherDay",
    slug: "motherday",
    thumbnail: thumbnailSharkie,
    description: "Interactive landing page",
  },
  /**  {
    title: "WebGL Particles",
    slug: "particles",
    thumbnail: thumbnailParticles,
    description: "Dynamic 3D particles",
  }, */
  {
    title: "KinderVianney",
    slug: "kindervianney",
    thumbnail: thumbnailPokedex,
    description: "Open-source learning project",
  },
] as const satisfies ProjectPreview[];
