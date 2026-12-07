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
    description: "App de cotizaciones",
  },
  {
    title: "Xintra",
    slug: "xintra",
    thumbnail: thumbnailCubeWar,
    description: "App web de tickets",
  },
  {
    title: "Elephpant",
    slug: "elephpant",
    thumbnail: thumbnailQuibbo,
    description: "Plataforma de juegos multijugador",
  },
  {
    title: "MotherDay",
    slug: "motherday",
    thumbnail: thumbnailSharkie,
    description: "Landing page interactiva",
  },
  /**  {
    title: "Partículas WebGL",
    slug: "particles",
    thumbnail: thumbnailParticles,
    description: "Partículas 3D dinámicas",
  }, */
  {
    title: "KinderVianney",
    slug: "kindervianney",
    thumbnail: thumbnailPokedex,
    description: "Proyecto educativo de código abierto",
  },
] as const satisfies ProjectPreview[];
