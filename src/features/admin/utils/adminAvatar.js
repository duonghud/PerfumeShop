export function getAdminInitials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AD';

  const firstInitial = Array.from(words[0])[0];
  const lastInitial = words.length > 1
    ? Array.from(words[words.length - 1])[0]
    : Array.from(words[0])[1] || firstInitial;

  return `${firstInitial}${lastInitial}`.toLocaleUpperCase('vi-VN');
}

export function getAdminAvatarUrl(user) {
  const candidate = user?.avatarUrl || user?.avatar;
  if (typeof candidate !== 'string') return null;

  const avatarUrl = candidate.trim();
  const isImageUrl = /^(https?:\/\/|data:image\/|\/|\.\/|[^ ]+\.(png|jpe?g|gif|webp|svg)(\?.*)?$)/i.test(avatarUrl);
  const isDefaultAvatar = /(?:^|[\/_-])(?:default|placeholder|no[-_]?avatar)(?:[\/_.?-]|$)|avatar[-_]?(?:default|placeholder)/i.test(avatarUrl);

  return avatarUrl && isImageUrl && !isDefaultAvatar ? avatarUrl : null;
}
