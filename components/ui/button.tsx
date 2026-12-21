import type { ComponentProps } from "react";

const variants = {
  primary: "border-gray-1000 bg-gray-1000 text-white",
  secondary: "border-gray-200 bg-background text-gray-1000 hover:bg-gray-100",
  tertiary: "border-transparent bg-transparent text-gray-1000 hover:bg-gray-100",
  /** For actions that take something away, such as suspending an event. */
  error: "border-red-900 bg-red-900 text-white",
};

type ButtonProps = Omit<ComponentProps<"button">, "className"> & { variant?: keyof typeof variants };

/** Label it Verb + Noun in Title Case: "Suspend Event". Defaults to type="button" so it never submits by accident. */
export const Button = ({ variant = "secondary", type = "button", ...props }: ButtonProps) => (
  <button
    type={type}
    className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-control border px-3 text-sm font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]}`}
    {...props}
  />
);
