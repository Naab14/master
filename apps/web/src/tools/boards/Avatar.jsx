import { avatarColor, initials, textOn } from './util';

export default function Avatar({ name, size = 22 }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold"
      style={{ background: avatarColor(name), color: textOn(avatarColor(name)), width: size, height: size, fontSize: size * 0.42 }}
    >
      {initials(name)}
    </span>
  );
}
