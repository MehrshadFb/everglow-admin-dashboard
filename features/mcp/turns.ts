import "server-only";

/** The agents share five database connections with the people, so one of them never uses more than this. */
const AT_ONCE = 2;

type Line = { running: number; waiting: (() => void)[] };
const lines = new Map<string, Line>();

/** Does the work as soon as fewer than two others with this id are being done on this server. The rest wait in line. */
export const takeTurn = async <T>(id: string, work: () => Promise<T>): Promise<T> => {
  const line = lines.get(id) ?? { running: 0, waiting: [] };
  lines.set(id, line);
  if (line.running < AT_ONCE) line.running++;
  else await new Promise<void>((resolve) => line.waiting.push(resolve));

  try {
    return await work();
  } finally {
    const next = line.waiting.shift();
    // Whoever is next takes this place over, so the number stays the same.
    if (next) next();
    else if (--line.running === 0) lines.delete(id);
  }
};
