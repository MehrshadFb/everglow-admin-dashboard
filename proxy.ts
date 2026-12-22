import type { NextRequest } from "next/server";
import { guard } from "@/lib/auth/guard";

export const proxy = (request: NextRequest) => guard(request);

export const config = {
  // Everything but the built scripts, styles and fonts. Don't add exceptions here: name them in the guard.
  matcher: ["/((?!_next/static/).*)"],
};
