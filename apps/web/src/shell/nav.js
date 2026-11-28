/* Navigation routes, permission filtering, mobile tab splitting, and sidebar preference.
 * Pure JS module (no JSX/components) so Vite React Fast Refresh stays clean. */
import {
  LayoutDashboard,
  CalendarRange,
  Users,
  ClipboardCheck,
  GraduationCap,
  ClipboardList,
  TreePalm,
  Columns3,
  PenTool,
  Settings,
  ShieldCheck,
} from 'lucide-react';

/* `needs` is the permission that shows the entry; the server enforces the
 * same permissions on the data (backend/access.js). */
export const SECTIONS = [
  { id: 'dashboard',  label: 'Dashboard',  icon: LayoutDashboard, group: 'main' },
  { id: 'schedule',   label: 'Schedule',   icon: CalendarRange,   needs: 'workforce.view',  group: 'plan' },
  { id: 'people',     label: 'People',     icon: Users,           needs: 'workforce.view',  group: 'plan' },
  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck,  needs: 'attendance.view', group: 'plan' },
  { id: 'training',   label: 'Training',   icon: GraduationCap,   needs: 'workforce.view',  group: 'plan' },
  { id: 'shifts',     label: 'Shift HQ',   icon: ClipboardList,   needs: 'shifthq.view',    group: 'tools' },
  { id: 'vacation',   label: 'Vacations',  icon: TreePalm,        needs: 'vacations.view',  group: 'tools' },
  { id: 'boards',     label: 'Boards',     icon: Columns3,        needs: 'boards.view',     group: 'tools' },
  { id: 'sketch',     label: 'Sketches',   icon: PenTool,         needs: 'sketches.use',    group: 'tools' },
  { id: 'setup',      label: 'Setup',      icon: Settings,        needs: 'workforce.view',  group: 'admin' },
  { id: 'admin',      label: 'Access',     icon: ShieldCheck,     role: 'admin',            group: 'admin' },
];

export const MOBILE_PRIMARY_IDS = ['dashboard', 'schedule', 'attendance', 'shifts'];
export const SIDEBAR_PREF_KEY = 'master-pref-sidebar';

export function sectionFromHash(hash = typeof window !== 'undefined' ? window.location.hash || '' : '') {
  // Vacation Planner share links (#share=…) open the planner, which reads the
  // snapshot from the hash itself.
  if (hash.startsWith('#share=')) return 'vacation';
  const id = hash.replace(/^#\/?/, '').split('/')[0];
  // #/ui is the base-controls review page; it isn't in the menu.
  return SECTIONS.some(s => s.id === id) || id === 'ui' ? id : 'dashboard';
}

export function navigate(id) {
  window.location.hash = `#/${id}`;
}

export function filterVisibleSections(me) {
  return SECTIONS.filter(s => {
    if (!me) return !s.needs && !s.role;
    if (me.role === 'guest') return s.id === 'sketch'; // outside guests: shared boards only
    if (s.role) return me.role === s.role;
    return !s.needs || me.permissions.includes(s.needs) || (s.id === 'schedule' && me.permissions.includes('self.view'));
  });
}

/* Mobile bottom bar shows up to 4 primary permitted destinations; any remaining
 * permitted routes move cleanly into the "More" bottom sheet. */
export function splitMobileNav(visible) {
  const byId = new Map(visible.map(s => [s.id, s]));
  const primary = [];
  const chosen = new Set();

  for (const id of MOBILE_PRIMARY_IDS) {
    const item = byId.get(id);
    if (item && primary.length < 4) {
      primary.push(item);
      chosen.add(item.id);
    }
  }
  for (const item of visible) {
    if (primary.length >= 4) break;
    if (!chosen.has(item.id)) {
      primary.push(item);
      chosen.add(item.id);
    }
  }

  const overflow = visible.filter(item => !chosen.has(item.id));
  return { primary, overflow };
}

export function loadSidebarCollapsed() {
  try {
    const raw = localStorage.getItem(SIDEBAR_PREF_KEY);
    if (!raw) return false;
    if (raw === 'collapsed') return true;
    if (raw === 'expanded') return false;
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'boolean') return parsed;
    return Boolean(parsed?.collapsed);
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed) {
  try {
    localStorage.setItem(SIDEBAR_PREF_KEY, JSON.stringify({ collapsed: Boolean(collapsed) }));
  } catch { /* ignore private-mode storage failures */ }
}
