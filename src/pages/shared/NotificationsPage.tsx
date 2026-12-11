import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/Layout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  deleteNotification,
  listUserNotifications,
  markNotificationRead,
} from '../../services/firestoreService.ts';
import type { NotificationItem } from '../../types/models.ts';

export default function NotificationsPage({ roleLabel }: { roleLabel: 'Student' | 'Company' }) {
  const { firebaseUser, refreshUserState } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const data = await listUserNotifications(firebaseUser.uid);
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [firebaseUser]);

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await refreshUserState();
  };

  const handleDelete = async (id: string) => {
    await deleteNotification(id);
    setItems((prev) => prev.filter((n) => n.id !== id));
    await refreshUserState();
  };

  return (
    <DashboardLayout title="Notifications" roleLabel={roleLabel}>
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] p-6 space-y-4">
        {loading ? (
          <p className="text-xs text-slate-400">Loading notifications...</p>
        ) : items.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Bell className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-medium text-white">All caught up</p>
            <p className="text-xs text-slate-400">
              Updates about applications, verification, and messages will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {items.map((item) => (
              <div
                key={item.id}
                className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  item.read ? 'opacity-65' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{item.title}</span>
                    <span className="text-[11px] text-[#A855F7]">{item.category}</span>
                  </div>
                  <p className="text-xs text-slate-300">{item.body}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.link && (
                    <Link
                      to={item.link}
                      className="px-3 py-1.5 rounded-lg border border-white/10 text-xs text-slate-200 hover:bg-white/5"
                    >
                      Open
                    </Link>
                  )}
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item.id)}
                      className="p-2 rounded-lg border border-white/10 text-slate-300 hover:text-white cursor-pointer"
                      title="Mark as read"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-lg border border-white/10 text-slate-400 hover:text-rose-300 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
