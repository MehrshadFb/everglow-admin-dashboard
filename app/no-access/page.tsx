import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { MessageCard } from "@/components/ui/message-card";
import { getAuth0 } from "@/lib/auth/auth0";
import { LOGOUT_PATH, signInUrl } from "@/lib/auth/paths";
import { getAccess } from "@/lib/auth/staff";

export const metadata: Metadata = { title: "No Access" };

/** Asks the API again, so it is never shown to someone who does have access. */
const NoAccessPage = async () => {
  const access = await getAccess();
  if (access.status === "staff") redirect("/");
  if (access.status === "signed-out") redirect(signInUrl({ notice: "ended" }));

  const email = (await getAuth0().getSession())?.user.email;
  const signedIn = email ? `You’re signed in as ${email}` : "You’re signed in";

  return (
    <MessageCard
      title="You Don’t Have Access"
      description={
        access.reason === "suspended"
          ? `${signedIn}, but this account is suspended. If that’s wrong, ask whoever runs Everglow.`
          : `${signedIn}, but this account isn’t a moderator. If it should be, ask whoever runs Everglow to add it.`
      }
    >
      <p className="text-gray-900">To use another account, sign out first.</p>
      <div>
        <ButtonLink variant="primary" size="large" href={LOGOUT_PATH}>
          Sign Out
        </ButtonLink>
      </div>
    </MessageCard>
  );
};

export default NoAccessPage;
