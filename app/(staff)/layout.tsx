import { Sidebar } from "@/components/shell/sidebar";
import { requireStaff } from "@/lib/auth/staff";

/** The shell around every staff page. Each page still calls requireStaff() itself: see the note there. */
const StaffLayout = async ({ children }: LayoutProps<"/">) => {
  const { name, username, role } = await requireStaff();

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main"
        className="sr-only rounded-control bg-background px-3 py-2 font-medium shadow-card focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10"
      >
        Skip to Content
      </a>
      <Sidebar account={{ name, username, role }} />
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-6 outline-none lg:p-8">
        <div className="mx-auto flex max-w-290 flex-col gap-6">{children}</div>
      </main>
    </div>
  );
};

export default StaffLayout;
