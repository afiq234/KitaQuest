import { InMemoryEventRepository } from "./InMemoryEventRepository";
import { describeEventRepositoryContract } from "./eventRepositoryContract";

describeEventRepositoryContract("InMemoryEventRepository", () => new InMemoryEventRepository());
