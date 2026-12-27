import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Popover } from '@headlessui/react';
import { FiBell } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { usePolling } from '../../hooks/usePolling';
import { notificationService } from '../../services/api';
import { formatDateTime } from '../../utils/orders';
import { playDing } from '../../utils/sound';

const LAST_HEARD = 'lastNotification';

const NotificationBell = ({ panelClass = 'sm:right-0' }) => {
  const { user } = useAuth();
  const [{ notifications, unread }, setData] = useState({ notifications: [], unread: 0 });

  // shortcut: consulta cada 15 s, pasar a WebSocket si hace falta que sea inmediato
  usePolling(async (isActive) => {
    try {
      const { data } = await notificationService.getAll();
      if (!isActive()) return;
      setData(data.data);
      // Un sonido por tanda de avisos, y solo en una de las pestañas abiertas
      const newest = data.data.notifications.find(({ readAt }) => !readAt)?.createdAt;
      if (newest && newest > (localStorage.getItem(LAST_HEARD) ?? '')) {
        localStorage.setItem(LAST_HEARD, newest);
        playDing();
      }
    } catch {
      // Se reintenta en la siguiente consulta
    }
  }, 15000, [user.id, user.role]);

  const handleOpen = () => {
    if (unread === 0) return;
    setData({ notifications, unread: 0 });
    notificationService.markRead().catch(() => {});
  };

  return (
    <Popover className="relative">
      <Popover.Button className="btn-icon relative" onClick={handleOpen} aria-label={`Notificaciones, ${unread} sin leer`}>
        <FiBell size={20} />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-xs font-semibold flex items-center justify-center tabular-nums">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Popover.Button>
      <Popover.Panel className={`card z-50 fixed inset-x-4 top-16 sm:absolute sm:inset-x-auto sm:top-full sm:mt-2 sm:w-80 p-2 shadow-xl ${panelClass}`}>
        {({ close }) => (
          <>
            <h2 className="px-3 py-2 font-semibold">Notificaciones</h2>
            {notifications.length === 0 && <p className="px-3 pb-3 muted">No tienes notificaciones.</p>}
            <ul className="max-h-96 overflow-y-auto">
              {notifications.map(({ id, text, link, readAt, createdAt }) => (
                <li key={id}>
                  <Link to={link} onClick={() => close()} className="block px-3 py-2.5 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800">
                    <span className={`block ${readAt ? '' : 'font-semibold'}`}>{text}</span>
                    <span className="text-sm muted">{formatDateTime(createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Popover.Panel>
    </Popover>
  );
};

export default NotificationBell;
