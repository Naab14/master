import { useI18n } from '../i18n';

/** Subtle consultant / permanent marker; admin picks dot, tag or none. */
export default function EmploymentMark({ person, mode = 'dot' }) {
  const { t } = useI18n();
  if (mode === 'none' || !person?.employment) return null;
  const label = person.employment === 'consultant' ? t('Consultant') : t('Permanent');
  if (mode === 'tag') {
    return <span className="wf-emp-tag" data-emp={person.employment}>{label}</span>;
  }
  return (
    <span
      className="wf-emp-dot"
      data-emp={person.employment}
      title={label}
      role="img"
      aria-label={label}
    />
  );
}
