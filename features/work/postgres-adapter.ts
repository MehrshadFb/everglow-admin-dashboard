import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";

type Transaction = Awaited<ReturnType<Awaited<ReturnType<PrismaPg["connect"]>>["startTransaction"]>>;

/** Sends a transaction's next query only once the one before it is answered. */
const oneAtATime = (transaction: Transaction): Transaction => {
  let last: Promise<unknown> = Promise.resolve();
  const inLine =
    <Query, Answer>(send: (query: Query) => Promise<Answer>) =>
    (query: Query) => {
      const answer = last.then(() => send(query));
      last = answer.catch(() => {});
      return answer;
    };

  transaction.queryRaw = inLine(transaction.queryRaw.bind(transaction));
  transaction.executeRaw = inLine(transaction.executeRaw.bind(transaction));
  return transaction;
};

/**
 * Prisma's adapter for Postgres, with the queries of a transaction one after the other. Prisma loads several relations
 * of a record together, but a transaction has one connection and pg 9 will refuse a second query on it. Until now pg
 * lined them up itself, so this makes nothing slower. Remove it once Prisma does this.
 */
export const createPostgresAdapter = (...options: ConstructorParameters<typeof PrismaPg>) => {
  const factory = new PrismaPg(...options);
  const connect = factory.connect.bind(factory);

  factory.connect = async () => {
    const adapter = await connect();
    const start = adapter.startTransaction.bind(adapter);
    adapter.startTransaction = async (isolationLevel) => oneAtATime(await start(isolationLevel));
    return adapter;
  };
  return factory;
};
