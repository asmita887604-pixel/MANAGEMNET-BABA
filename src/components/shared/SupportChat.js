import { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Send, User, ShieldAlert, Headset } from 'lucide-react';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function SupportChat({ bookingId, currentUserType, currentUserId, currentUserName }) {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (!bookingId) return;

        // 1. Fetch historical support messages
        const fetchMessages = async () => {
            const { data } = await supabase
                .from('support_messages') // strictly querying the support table
                .select('*')
                .eq('booking_id', bookingId)
                .order('created_at', { ascending: true });
            
            if (data) setMessages(data);
            setLoading(false);
            setTimeout(scrollToBottom, 100);
        };
        fetchMessages();

        // 2. Subscribe to Real-Time WebSockets
        const channel = supabase
            .channel(`support_${bookingId}`)
            .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `booking_id=eq.${bookingId}` },
                (payload) => {
                    setMessages((prev) => [...prev, payload.new]);
                    setTimeout(scrollToBottom, 100);
                }
            )
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [bookingId]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        const payload = {
            booking_id: bookingId,
            sender_id: currentUserId,
            sender_type: currentUserType, 
            sender_name: currentUserName,
            message: newMessage.trim()
        };

        setNewMessage(''); 
        await supabase.from('support_messages').insert([payload]);
    };

    return (
        <div className="chat-module">
            <div className="chat-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Headset size={18} color="#2563eb" />
                    <h4>Admin Support Desk</h4>
                </div>
                <span>Private</span>
            </div>
            
            <div className="chat-body">
                {loading ? <div className="chat-loader">Connecting to support...</div> : messages.length === 0 ? (
                    <div className="chat-empty">Send a message to platform support...</div>
                ) : (
                    messages.map((msg) => {
                        const isMe = msg.sender_id === currentUserId;
                        return (
                            <div key={msg.id} className={`message-wrapper ${isMe ? 'sent' : 'received'}`}>
                                {!isMe && (
                                    <div className="msg-avatar">
                                        {msg.sender_type === 'ADMIN' ? <ShieldAlert size={14}/> : <User size={14}/>}
                                    </div>
                                )}
                                <div className={`message-bubble ${msg.sender_type.toLowerCase()}`}>
                                    {!isMe && <span className="sender-name">{msg.sender_name} ({msg.sender_type})</span>}
                                    <p>{msg.message}</p>
                                    <span className="timestamp">{new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSend} className="chat-input-area">
                <input 
                    type="text" 
                    placeholder="Type your message to support..." 
                    value={newMessage} 
                    onChange={(e) => setNewMessage(e.target.value)}
                />
                <button type="submit" disabled={!newMessage.trim()}><Send size={18} /></button>
            </form>

            <style jsx>{`
                .chat-module { display: flex; flex-direction: column; background: #f8fafc; border: 1px solid #bfdbfe; border-radius: 12px; height: 500px; overflow: hidden; }
                .chat-header { background: #eff6ff; padding: 16px; border-bottom: 1px solid #bfdbfe; display: flex; justify-content: space-between; align-items: center; }
                .chat-header h4 { margin: 0; font-size: 0.95rem; color: #1e3a8a; }
                .chat-header span { font-size: 0.75rem; color: #2563eb; font-weight: 600; text-transform: uppercase; background: #dbeafe; padding: 4px 8px; border-radius: 4px;}
                
                .chat-body { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
                .chat-loader, .chat-empty { text-align: center; color: #94a3b8; font-size: 0.85rem; margin-top: 40px; }
                
                .message-wrapper { display: flex; gap: 8px; max-width: 85%; }
                .message-wrapper.sent { align-self: flex-end; flex-direction: row-reverse; }
                .message-wrapper.received { align-self: flex-start; }
                
                .msg-avatar { width: 28px; height: 28px; border-radius: 50%; background: #dbeafe; display: flex; align-items: center; justify-content: center; color: #1d4ed8; flex-shrink: 0; }
                
                .message-bubble { padding: 10px 14px; border-radius: 12px; display: flex; flex-direction: column; gap: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
                .message-bubble.customer { background: white; border: 1px solid #e2e8f0; border-top-left-radius: 4px; }
                .message-bubble.admin { background: #eff6ff; border: 1px solid #bfdbfe; border-top-left-radius: 4px; }
                
                .message-wrapper.sent .message-bubble { background: #2563eb; color: white; border: none; border-top-right-radius: 4px; border-top-left-radius: 12px; }
                
                .sender-name { font-size: 0.7rem; font-weight: 700; opacity: 0.7; }
                .message-wrapper.sent .sender-name { display: none; }
                
                .message-bubble p { margin: 0; font-size: 0.9rem; line-height: 1.4; }
                .timestamp { font-size: 0.65rem; opacity: 0.6; align-self: flex-end; margin-top: 2px; }
                
                .chat-input-area { display: flex; padding: 12px; background: white; border-top: 1px solid #e2e8f0; gap: 8px; }
                .chat-input-area input { flex: 1; padding: 10px 16px; border: 1px solid #cbd5e1; border-radius: 20px; outline: none; font-size: 0.9rem; }
                .chat-input-area input:focus { border-color: #2563eb; }
                .chat-input-area button { background: #2563eb; color: white; border: none; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
                .chat-input-area button:disabled { opacity: 0.5; cursor: not-allowed; }
            `}</style>
        </div>
    );
}