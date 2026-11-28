import { Avatar as SharedAvatar } from '../../ui';
import { avatarColor } from './util';

export default function Avatar({ name, size = 22 }) {
  return <SharedAvatar name={name} color={avatarColor(name)} size={size} />;
}
