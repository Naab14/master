export default function Textarea({ className = '', ...rest }) {
  return <textarea className={`ui-input ui-textarea ${className}`.trim()} {...rest} />;
}
