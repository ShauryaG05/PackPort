import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority";
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-[rgba(59,130,246,0.5)] active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:bg-[#fafafa] disabled:text-[#a3a3a3] aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-[#000000] text-[#ffffff] active:bg-[#090909]",
        outline:
          "border-[#d4d4d4] bg-[#ffffff] text-[#000000] active:bg-[#fafafa] aria-expanded:bg-[#fafafa]",
        secondary:
          "bg-[#fafafa] text-[#000000] border-[#e5e5e5] aria-expanded:bg-[#fafafa]",
        ghost:
          "text-[#525252] active:bg-[#fafafa] aria-expanded:bg-[#fafafa]",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        link: "text-[#000000] underline-offset-4 underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-6 gap-1 rounded-full px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-full px-3.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-1.5 px-6 [&_svg:not([class*='size-'])]:size-4",
        icon: "size-9 rounded-full",
        "icon-xs":
          "size-6 rounded-full [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-full",
        "icon-lg": "size-10 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  render,
  children,
  nativeButton,
  ...props
}) {
  const effectiveRender = render || (asChild && React.isValidElement(children) ? children : undefined);
  const isCustomElement = Boolean(effectiveRender && effectiveRender.type !== "button");
  const computedNativeButton = nativeButton !== undefined ? nativeButton : (isCustomElement ? false : undefined);

  return (
    <ButtonPrimitive
      data-slot="button"
      render={effectiveRender}
      nativeButton={computedNativeButton}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {effectiveRender ? undefined : children}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }

