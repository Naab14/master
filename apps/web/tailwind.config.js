/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        ui: 'var(--font-ui)',
        display: 'var(--font-display)',
        mono: 'var(--font-mono)',
        // Legacy Tailwind aliases mapped to self-hosted tokens (zero external fonts)
        heading: 'var(--font-display)',
        body: 'var(--font-ui)',
      },
      colors: {
        ground: 'var(--surface-ground)',
        sidebar: 'var(--surface-sidebar)',
        panel: 'var(--surface-panel)',
        elevated: 'var(--surface-elevated)',
        soft: 'var(--surface-soft)',
        hover: 'var(--surface-hover)',
        backdrop: 'var(--backdrop)',
        line: { DEFAULT: 'var(--line)', strong: 'var(--line-strong)' },
        ink: { DEFAULT: 'var(--ink)', 2: 'var(--ink-2)', 3: 'var(--ink-3)' },
        focus: { DEFAULT: 'var(--focus)', on: 'var(--on-focus)' },
        primary: { DEFAULT: 'var(--primary)', on: 'var(--on-primary)' },
        ok: { bg: 'var(--ok-bg)', fg: 'var(--ok-fg)', solid: 'var(--ok-solid)', on: 'var(--on-ok-solid)' },
        warn: { bg: 'var(--warn-bg)', fg: 'var(--warn-fg)', solid: 'var(--warn-solid)', on: 'var(--on-warn-solid)' },
        bad: { bg: 'var(--bad-bg)', fg: 'var(--bad-fg)', solid: 'var(--bad-solid)', on: 'var(--on-bad-solid)' },
        idle: { bg: 'var(--idle-bg)', fg: 'var(--idle-fg)' },
        leave: {
          approved: 'var(--leave-approved-bg)',
          'approved-fg': 'var(--leave-approved-fg)',
          pending: 'var(--leave-pending-bg)',
          'pending-fg': 'var(--leave-pending-fg)',
          'pending-edge': 'var(--leave-pending-edge)',
          draft: 'var(--leave-draft-bg)',
          'draft-fg': 'var(--leave-draft-fg)',
          requested: 'var(--leave-requested-bg)',
          'requested-fg': 'var(--leave-requested-fg)',
          'requested-edge': 'var(--leave-requested-edge)',
        },
      },
      borderRadius: {
        pill: 'var(--radius-pill)',
        control: 'var(--radius-control)',
        panel: 'var(--radius-panel)',
        sheet: 'var(--radius-sheet)',
      },
      boxShadow: {
        panel: 'var(--shadow-panel)',
        elevated: 'var(--shadow-elevated)',
      },
      spacing: {
        touch: 'var(--touch)',
      },
      zIndex: {
        sticky: 'var(--z-sticky)',
        header: 'var(--z-header)',
        nav: 'var(--z-nav)',
        popover: 'var(--z-popover)',
        sheet: 'var(--z-sheet)',
        dialog: 'var(--z-dialog)',
        toast: 'var(--z-toast)',
        drag: 'var(--z-drag)',
      },
    },
  },
  plugins: [],
};
