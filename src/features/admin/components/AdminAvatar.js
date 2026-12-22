import React, { useState } from 'react';
import { getAdminAvatarUrl, getAdminInitials } from '../utils/adminAvatar';

export default function AdminAvatar({ user, className = '' }) {
  const avatarUrl = getAdminAvatarUrl(user);
  const [failedUrl, setFailedUrl] = useState(null);
  const name = user?.name || 'Quản trị viên';
  const showImage = avatarUrl && failedUrl !== avatarUrl;

  return (
    <div className={className} role="img" aria-label={`Ảnh đại diện ${name}`}>
      {showImage ? (
        <img src={avatarUrl} alt="" onError={() => setFailedUrl(avatarUrl)} />
      ) : (
        <span aria-hidden="true">{getAdminInitials(name)}</span>
      )}
    </div>
  );
}
