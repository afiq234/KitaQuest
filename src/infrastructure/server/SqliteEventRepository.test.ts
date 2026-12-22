import { SqliteEventRepository } from "./SqliteEventRepository";
import { describeEventRepositoryContract } from "./eventRepositoryContract";

describeEventRepositoryContract("SqliteEventRepository", () => new SqliteEventRepository(":memory:"));
