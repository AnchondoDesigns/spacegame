import * as React from "react";

/**
 * Minimal Slot: merges its props/className onto a single child element.
 * Lets components like <Button asChild> render as e.g. a Next <Link>.
 */
export const Slot = React.forwardRef<HTMLElement, { children?: React.ReactNode } & Record<string, unknown>>(
  ({ children, ...props }, ref) => {
    if (!React.isValidElement(children)) return null;
    const child = children as React.ReactElement<Record<string, unknown>>;
    const childProps = child.props;

    const className = [props.className, childProps.className]
      .filter(Boolean)
      .join(" ");

    return React.cloneElement(child, {
      ...props,
      ...childProps,
      className: className || undefined,
      ref,
    });
  },
);
Slot.displayName = "Slot";
