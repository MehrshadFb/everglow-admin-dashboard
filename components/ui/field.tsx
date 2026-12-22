import { type ComponentProps, type ReactNode, useId } from "react";

type FieldProps = { label: string; hint?: ReactNode };

const control = "h-10 w-full min-w-0 rounded-control border border-gray-700 bg-background px-3 text-sm text-gray-1000";

const Field = ({ id, label, hint, children }: FieldProps & { id: string; children: ReactNode }) => (
  <div className="flex flex-col gap-1.5 text-sm">
    <label htmlFor={id} className="font-medium">
      {label}
    </label>
    {children}
    {hint && (
      <p id={`${id}-hint`} className="text-[13px] leading-4.5 text-pretty text-gray-900">
        {hint}
      </p>
    )}
  </div>
);

type TextFieldProps = FieldProps & Omit<ComponentProps<"input">, "id" | "className">;

/** One line to fill in. `type` can be "date" or "datetime-local" too. The browser checks required, min and max. */
export const TextField = ({ label, hint, ...props }: TextFieldProps) => {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={control} {...props} />
    </Field>
  );
};

type SelectFieldProps = FieldProps &
  Omit<ComponentProps<"select">, "id" | "className" | "children"> & { options: { value: string; label: string }[] };

/** One of a list, when each option says enough by its name. */
export const SelectField = ({ label, hint, options, ...props }: SelectFieldProps) => {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <select id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={control} {...props}>
        {options.map(({ value, label: text }) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
};
