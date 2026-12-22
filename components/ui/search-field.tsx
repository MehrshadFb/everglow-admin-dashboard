import Form from "next/form";
import { useId } from "react";
import { Icon } from "@/components/ui/icon";

type SearchFieldProps = {
  /** The page that answers. What was typed arrives there as the parameter `name`. */
  action: string;
  name: string;
  /** Says what it searches. Screen readers only: the placeholder says it to everyone else. */
  label: string;
  placeholder: string;
  defaultValue?: string;
  /** What was wrong with the last search. */
  error?: string;
};

/** Searches on Enter. */
export const SearchField = ({ action, name, label, placeholder, defaultValue, error }: SearchFieldProps) => {
  const errorId = useId();

  return (
    <Form action={action} prefetch={false} role="search" className="flex max-w-105 min-w-0 flex-col gap-1.5">
      <label className="flex h-8 items-center gap-2 rounded-control border border-gray-200 px-2.5 text-gray-900 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700">
        <Icon name="search" />
        <span className="sr-only">{label}</span>
        <input
          type="search"
          name={name}
          defaultValue={defaultValue}
          placeholder={placeholder}
          required
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent text-gray-1000 outline-none placeholder:text-gray-900"
        />
      </label>
      {error && (
        <p id={errorId} role="alert" className="text-[13px] leading-4.5 text-red-900">
          {error}
        </p>
      )}
    </Form>
  );
};
