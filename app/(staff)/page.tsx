import { ButtonLink } from "@/components/ui/button";
import { MessageCard } from "@/components/ui/message-card";
import { LOGOUT_PATH } from "@/lib/auth/paths";
import { requireStaff } from "@/lib/auth/staff";

const HomePage = async () => {
  const { name, username, role } = await requireStaff();
  const who = name ?? (username ? `@${username}` : "staff");

  return (
    <MessageCard
      title="You’re Signed In"
      description={`${who}, ${role === "ADMIN" ? "admin" : "moderator"}. There is nothing to manage yet.`}
    >
      <div>
        <ButtonLink size="large" href={LOGOUT_PATH}>
          Sign Out
        </ButtonLink>
      </div>
    </MessageCard>
  );
};

export default HomePage;
