import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-medium transition-all active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 whitespace-nowrap",
  {
    variants: {
      variant: {
        primary:
          "gradient-coffee text-primary-foreground shadow-[var(--shadow-soft)] hover:brightness-105",
        accent:
          "gradient-accent text-accent-foreground shadow-[var(--shadow-soft)] hover:brightness-105",
        outline:
          "border border-border bg-surface/85 text-foreground shadow-[var(--shadow-field)] backdrop-blur-sm hover:border-border-strong hover:bg-surface-muted/80",
        ghost: "text-foreground hover:bg-surface-muted",
        danger:
          "bg-bad text-white shadow-[0_8px_20px_-12px_rgba(192,73,47,0.55)] hover:bg-bad/90",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-6 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { buttonVariants };
