import { env } from "cloudflare:workers";
import type { SchoolBindings } from "./school-database";

export const bindings: SchoolBindings = {
  get DB() { return env.DB; },
  get NOR_QUEST_SETUP_TOKEN() { return env.NOR_QUEST_SETUP_TOKEN; },
  cloudflare: true,
};
