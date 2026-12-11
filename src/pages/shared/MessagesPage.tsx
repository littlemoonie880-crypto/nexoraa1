import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { DashboardLayout } from '../../components/Layout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  listConversationMessages,
  listConversations,
  sendConversationMessage,
} from '../../services/firestoreService.ts';
import type { ChatMessage, Conversation } from '../../types/models.ts';

export default function MessagesPage({ roleLabel }: { roleLabel: 'Student' | 'Company' }) {
  const { firebaseUser, userRecord, studentProfile, companyProfile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoading(true);
    listConversations(firebaseUser.uid)
      .then((list) => {
        setConversations(list);
        if (list.length > 0 && !activeConv) {
          setActiveConv(list[0]);
        }
      })
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  useEffect(() => {
    if (!activeConv) {
      setMessages([]);
      return;
    }
    listConversationMessages(activeConv.id).then(setMessages);
  }, [activeConv]);

  const myName =
    studentProfile?.fullName || companyProfile?.companyName || userRecord?.displayName || 'Member';

  const getOtherName = (conv: Conversation) => {
    if (!firebaseUser) return conv.participantBName;
    const sorted = [...conv.participantIds].sort();
    return sorted[0] === firebaseUser.uid ? conv.participantBName : conv.participantAName;
  };

  const getOtherUid = (conv: Conversation) => {
    if (!firebaseUser) return '';
    return conv.participantIds.find((id) => id !== firebaseUser.uid) || '';
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeConv || !draft.trim()) return;
    setSending(true);
    try {
      await sendConversationMessage({
        convId: activeConv.id,
        senderId: firebaseUser.uid,
        senderName: myName,
        recipientId: getOtherUid(activeConv),
        body: draft,
      });
      setDraft('');
      const updated = await listConversationMessages(activeConv.id);
      setMessages(updated);
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout title="Messages" roleLabel={roleLabel}>
      <div className="rounded-2xl bg-[#171923]/85 border border-white/[0.08] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
        {/* Threads List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-white/[0.08] p-4 space-y-2">
          <h2 className="text-xs font-semibold text-slate-400 px-2 pb-2">Conversations</h2>
          {loading ? (
            <p className="text-xs text-slate-400 px-2">Loading threads...</p>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-slate-400 px-2 py-4">
              No active conversations yet. Start a conversation from any opportunity or student profile.
            </p>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setActiveConv(conv)}
                className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                  activeConv?.id === conv.id
                    ? 'bg-gradient-to-r from-[#A855F7]/20 to-[#287BFF]/20 border border-[#A855F7]/40'
                    : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                <p className="text-sm font-semibold text-white truncate">{getOtherName(conv)}</p>
                <p className="text-[11px] text-[#A855F7] truncate">{conv.subject}</p>
                <p className="text-xs text-slate-400 truncate mt-1">{conv.lastMessage}</p>
              </button>
            ))
          )}
        </div>

        {/* Message Stream */}
        <div className="md:col-span-8 flex flex-col justify-between p-5">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              Select a conversation to view messages.
            </div>
          ) : (
            <>
              <div className="pb-3 border-b border-white/[0.08] mb-4">
                <p className="text-sm font-semibold text-white">{getOtherName(activeConv)}</p>
                <p className="text-xs text-slate-400">{activeConv.subject}</p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto max-h-[340px] pr-1">
                {messages.map((msg) => {
                  const mine = msg.senderId === firebaseUser?.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                          mine
                            ? 'bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-white'
                            : 'bg-[#08090D] border border-white/10 text-slate-200'
                        }`}
                      >
                        <p className="font-semibold text-[11px] opacity-80 mb-0.5">
                          {msg.senderName}
                        </p>
                        <p>{msg.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="pt-4 mt-4 border-t border-white/[0.08] flex gap-3">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#08090D] border border-white/10 text-sm text-white focus:outline-none focus:border-[#A855F7]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#287BFF] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
