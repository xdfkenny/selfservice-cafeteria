import { useState, useEffect } from 'react';
import { LiveRegion } from './LiveRegion';

export function CartAnnouncer({
  itemCount,
  total,
}: {
  itemCount: number;
  total: string;
}) {
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    setAnnouncement(`Cart updated. ${itemCount} items. Total: ${total}`);
  }, [itemCount, total]);

  return <LiveRegion message={announcement} priority="polite" />;
}
