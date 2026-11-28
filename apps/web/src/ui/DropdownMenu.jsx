import * as RadixMenu from 'radix-ui/dropdown-menu';

/* Accessible action menu built on Radix DropdownMenu.
 * items: [{ id, label, icon?: Component, danger?: boolean, disabled?: boolean, active?: boolean, onSelect }]
 */
export default function DropdownMenu({
  trigger,
  items = [],
  align = 'end',
  sideOffset = 6,
  className = '',
  children,
}) {
  return (
    <RadixMenu.Root>
      <RadixMenu.Trigger asChild>{trigger}</RadixMenu.Trigger>
      <RadixMenu.Portal>
        <RadixMenu.Content
          align={align}
          sideOffset={sideOffset}
          collisionPadding={12}
          className={`ui-menu ${className}`.trim()}
        >
          {items.map((item, idx) => {
            if (item.separator) {
              return <RadixMenu.Separator key={item.id || `sep-${idx}`} className="ui-menu__sep" />;
            }
            const Icon = item.icon;
            return (
              <RadixMenu.Item
                key={item.id || item.label}
                disabled={item.disabled}
                onSelect={item.onSelect}
                className={`ui-menu__item ${item.danger ? 'ui-menu__item--danger' : ''} ${item.active ? 'ui-menu__item--active' : ''}`.trim()}
              >
                {Icon && <Icon size={15} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
              </RadixMenu.Item>
            );
          })}
          {children}
        </RadixMenu.Content>
      </RadixMenu.Portal>
    </RadixMenu.Root>
  );
}
