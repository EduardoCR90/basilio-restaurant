import type { RestaurantConfigInput } from "@restaurant-platform/astro-template/config";

export const restaurantConfig = {
  "contractVersion": 1,
  "restaurantKey": "basilio",
  "site": {
    "url": "https://eduardocr90.github.io/",
    "base": "/basilio-restaurant"
  },
  "sanity": {
    "projectId": "xwqfvidd",
    "dataset": "production"
  },
  "requiredSlugs": [
    "inicio",
    "carta",
    "restaurante",
    "reservas"
  ],
  "theme": {
    "preset": "lagar"
  },
  "assets": {
    "favicon": "/favicon.svg",
    "socialImage": {
      "path": "/og-default.png",
      "alt": "Basilio · imagen para compartir",
      "type": "image/png",
      "width": 1200,
      "height": 630
    },
    "imageOrigins": []
  },
  "deployment": {
    "provider": "github-pages",
    "reportEndpoint": "https://wanrzgumoamryuybmopa.supabase.co/functions/v1/publications"
  }
} satisfies RestaurantConfigInput;
