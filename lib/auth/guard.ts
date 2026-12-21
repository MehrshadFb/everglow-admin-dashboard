import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getAuth0 } from "@/lib/auth/auth0";
import { CALLBACK_PATH, LOGIN_PATH, LOGOUT_PATH, safeReturnTo, SIGN_IN_PATH, signInUrl } from "@/lib/auth/paths";
import { getEnv } from "@/lib/env";

const redirectTo = (path: string) => NextResponse.redirect(new URL(path, getEnv().APP_BASE_URL));

/**
 * The library forwards whatever is in the address to Auth0, so a link could swap the connection or the audience.
 * Only what we set ourselves goes through.
 */
const withQuery = (request: NextRequest, query: Record<string, string>) => {
  const url = new URL(request.nextUrl.pathname, getEnv().APP_BASE_URL);
  url.search = new URLSearchParams(query).toString();
  return new NextRequest(url, { headers: request.headers, method: request.method });
};

/** The library answers a failure with a bare line of text. Keep its cookies, but show our own page. */
const orSignInPage = (response: NextResponse, path: string) => {
  if (response.status < 400) return response;
  const redirect = redirectTo(path);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
};

const logIn = async (request: NextRequest) => {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));
  const response = await getAuth0().middleware(withQuery(request, { returnTo }));
  return orSignInPage(response, signInUrl({ notice: "failed", returnTo }));
};

const logOut = async (request: NextRequest) => {
  const returnTo = new URL(SIGN_IN_PATH, getEnv().APP_BASE_URL).toString();
  return orSignInPage(await getAuth0().middleware(withQuery(request, { returnTo })), SIGN_IN_PATH);
};

/** Paths the library would answer itself: the access token, the profile, other ways to sign in, Auth0's own APIs. */
const isUnusedLibraryPath = (pathname: string) => /^\/(auth|me|my-org)\//.test(pathname);

/** Runs before every page and route. Everything needs a session unless it is named here, so a new page is protected. */
export const guard = async (request: NextRequest): Promise<NextResponse> => {
  const { pathname, search } = request.nextUrl;

  if (pathname === LOGIN_PATH) return logIn(request);
  if (pathname === LOGOUT_PATH) return logOut(request);
  if (pathname === CALLBACK_PATH) return getAuth0().middleware(request);
  if (isUnusedLibraryPath(pathname)) return new NextResponse(null, { status: 404 });
  if (pathname === SIGN_IN_PATH) return NextResponse.next();

  const session = await getAuth0().getSession(request);
  const isSignedIn = session !== null && session.tokenSet.expiresAt > Date.now() / 1000;
  if (!isSignedIn) {
    const isPageView = request.method === "GET" || request.method === "HEAD";
    return isPageView
      ? redirectTo(signInUrl({ returnTo: pathname + search }))
      : new NextResponse(null, { status: 401 });
  }

  // Not one of the library's own paths, so all this does is restart the idle hour.
  return getAuth0().middleware(request);
};
