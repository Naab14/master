import * as RadixPopover from 'radix-ui/popover';

/* Accessible floating popover styled with semantic tokens and viewport collision padding. */
export default function Popover({
  open,
  onOpenChange,
  trigger,
  side = 'bottom',
  align = 'start',
  sideOffset = 6,
  className = '',
  children,
}) {
  return (
    <RadixPopover.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>}
      <RadixPopover.Portal>
        <RadixPopover.Content
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={12}
          className={`ui-popover ${className}`.trim()}
        >
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
