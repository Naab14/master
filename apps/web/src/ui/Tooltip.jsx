import * as RadixTooltip from 'radix-ui/tooltip';

/* Lightweight Radix Tooltip for icon buttons and dense table headers. */
export default function Tooltip({ label, side = 'top', sideOffset = 6, children }) {
  if (!label) return children;
  return (
    <RadixTooltip.Provider delayDuration={250}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content side={side} sideOffset={sideOffset} className="ui-tooltip">
            {label}
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
