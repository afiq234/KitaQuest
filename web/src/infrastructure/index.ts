/** INFRASTRUCTURE — adapters for the domain ports (HTTP to a KitaQuest guild node). */
import type { Repositories } from "@/application";
import { HttpClient, type HttpClientOptions } from "./http/HttpClient";
import {
  HttpActivityRepository,
  HttpAdventurerRepository,
  HttpAuthRepository,
  HttpCategoryRepository,
  HttpModerationRepository,
  HttpQuestRepository,
} from "./repositories/HttpRepositories";

export { HttpClient } from "./http/HttpClient";

export function createHttpRepositories(options: HttpClientOptions): Repositories {
  const http = new HttpClient(options);
  return {
    auth: new HttpAuthRepository(http),
    quests: new HttpQuestRepository(http),
    categories: new HttpCategoryRepository(http),
    adventurers: new HttpAdventurerRepository(http),
    activity: new HttpActivityRepository(http),
    moderation: new HttpModerationRepository(http),
  };
}
