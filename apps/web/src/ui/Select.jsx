export default function Select({ className = '', ...rest }) {
  return <select className={`ui-input ${className}`.trim()} {...rest} />;
}
