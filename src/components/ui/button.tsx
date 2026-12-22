import { Slot } from "@radix-ui/react-slot";
import { ComponentProps } from "react";
import { tv, type VariantProps } from "tailwind-variants";

const buttonVariants = tv({
  base: "text-zinc-400 rounded-lg hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-50 disabled:pointer-events-none aria-disabled:opacity-50 aria-disabled:pointer-events-none",

  variants: {
    size: {
      default: "px-3 py-2",
      icon: "p-2",
      "icon-sm": "p-1",
    },
  },

  defaultVariants: {
    size: "default",
  },
});

interface ButtonProps
  extends ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ size, className, asChild, ...props }: ButtonProps) {
  // Com asChild, os estilos e props vão para o elemento filho (ex.: um <a>).
  const Component = asChild ? Slot : "button";

  return (
    <Component className={buttonVariants({ size, className })} {...props} />
  );
}
