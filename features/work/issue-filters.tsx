import { Suspense } from "react";
import { PageLink } from "@/components/ui/button";
import { LinkMenu } from "@/components/ui/link-menu";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { SearchField } from "@/components/ui/search-field";
import { Loading, Skeleton } from "@/components/ui/skeleton";
import type { Actor } from "@/features/work/access";
import { type Choices, listChoices } from "@/features/work/choices";
import { priorityLabels } from "@/features/work/describe-issue";
import { isNarrowed, issuesHref, type IssueView, unfiltered, viewParams } from "@/features/work/issue-view";
import { firstPage } from "@/lib/list-page";

type FilterKey = "assignee" | "project" | "label" | "priority";
type Option = { value: string; label: string };

type IssueFiltersProps = { view: IssueView; actor: Actor };

const toOptions = (rows: { id: string; name: string }[]): Option[] =>
  rows.map(({ id, name }) => ({ value: id, label: name }));

export const IssueMenus = ({ view, actor, choices }: IssueFiltersProps & { choices: Choices }) => {
  const you = choices.members.filter(({ id }) => id === actor.id);
  const others = choices.members.filter(({ id }) => id !== actor.id);

  const menu = (key: FilterKey, name: string, options: Option[]) => {
    const link = (value: string | null, label: string) => ({
      label,
      href: issuesHref({ ...view, [key]: value, page: firstPage }),
      current: view[key] === value,
    });
    const items = [link(null, `Any ${name}`), ...options.map(({ value, label }) => link(value, label))];
    // The address may name one that is no longer on the list, such as a former teammate.
    const value = items.find(({ current }) => current)?.label ?? `Other ${name}`;
    return <LinkMenu label={name} value={value} items={items} isNarrowing={view[key] !== null} />;
  };

  return (
    <>
      {menu("assignee", "Assignee", [
        { value: "none", label: "Unassigned" },
        ...you.map(({ id, name }) => ({ value: id, label: `${name} (You)` })),
        ...toOptions(others),
      ])}
      {menu("project", "Project", [{ value: "none", label: "No Project" }, ...toOptions(choices.projects)])}
      {menu("label", "Label", toOptions(choices.labels))}
      {menu(
        "priority",
        "Priority",
        choices.priorities.map((priority) => ({ value: priority, label: priorityLabels[priority] })),
      )}
    </>
  );
};

const LoadedMenus = async (props: IssueFiltersProps) => (
  <IssueMenus {...props} choices={await listChoices(props.actor)} />
);

const MenusSkeleton = () => (
  <Loading label="Loading Filters">
    <div className="flex flex-wrap gap-2">
      {["w-34", "w-31", "w-28", "w-30"].map((width) => (
        <Skeleton key={width} className={`h-9! ${width}`} />
      ))}
    </div>
  </Loading>
);

/** Before the address is known. */
export const IssueFiltersSkeleton = () => (
  <div className="flex flex-wrap gap-2">
    <span className="h-9 min-w-0 flex-[1_1_260px] rounded-control border border-gray-200" />
    <MenusSkeleton />
  </div>
);

/** The search works at once. The menus follow when the tracker has said what there is to choose from. */
export const IssueFilters = ({ view, actor }: IssueFiltersProps) => {
  const { q: _q, ...keep } = viewParams(view);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchField
        // Starts over when the search changes in another way, such as by the back button.
        key={view.search}
        action="/issues"
        name="q"
        label="Search issues"
        placeholder="Issue key, title or text"
        defaultValue={view.search ?? undefined}
        isFilter
        keep={keep}
      />
      <LoadBoundary key={issuesHref(view)} what="The filters">
        <Suspense fallback={<MenusSkeleton />}>
          <LoadedMenus view={view} actor={actor} />
        </Suspense>
      </LoadBoundary>
      {isNarrowed(view) && (
        <PageLink variant="tertiary" href={issuesHref({ ...view, ...unfiltered })}>
          Clear Filters
        </PageLink>
      )}
    </div>
  );
};
