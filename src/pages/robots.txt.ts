import type { APIRoute } from "astro";
import { robots } from "@restaurant-platform/astro-template/lib/site-index";
import { getContent } from "../lib/content";

export const GET: APIRoute = async ({site}) => {
  if (!site) throw new Error("Missing site URL");
  return robots(await getContent(), site);
};
