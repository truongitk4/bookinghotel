import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button, Input, Avatar, Badge, Drawer, List, Spin, message } from 'antd';
import { MessageOutlined, SendOutlined, UserOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import axios from 'axios';
import './Chat.scss';

const BACKEND_WS = process.env.REACT_APP_WS_URL || 'ws://localhost:8089/ws-raw';
const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:8089';

const stompFrame = (command, headers = {}, body = '') => {
    let f = command + '\n';
    if (command === 'CONNECT' && !headers['host']) {
        headers['host'] = 'localhost';
    }
    for (const [k, v] of Object.entries(headers)) f += `${k}:${v}\n`;
    return f + '\n' + body + '\0';
};

const AI_BOT_ID = "00000000-0000-0000-0000-000000000000";

const parseFrame = (raw) => {
    const normalized = raw.replace(/\r/g, '');
    const nullIdx = normalized.indexOf('\0');
    const str = nullIdx >= 0 ? normalized.substring(0, nullIdx) : normalized;
    
    const doubleNewlineIdx = str.indexOf('\n\n');
    if (doubleNewlineIdx === -1) {
        return { command: str.trim(), headers: {}, body: '' };
    }
    
    const head = str.substring(0, doubleNewlineIdx);
    const body = str.substring(doubleNewlineIdx + 2);
    
    const lines = head.split('\n');
    const command = lines[0].trim();
    const headers = {};
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const colonIdx = line.indexOf(':');
        if (colonIdx >= 0) {
            const key = line.substring(0, colonIdx).trim();
            const val = line.substring(colonIdx + 1).trim();
            headers[key] = val;
        }
    }
    return { command, headers, body };
};

const Chat = () => {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [connected, setConn] = useState(false);
    const [recipientId, setRecipientId] = useState(null);
    const [recipientName, setRecipientName] = useState('');
    const [userList, setUserList] = useState([]);
    const [userId, setUserId] = useState(localStorage.getItem('userId'));
    const [role, setRole] = useState(localStorage.getItem('role'));
    const [isTyping, setIsTyping] = useState(false);
    const [otherIsTyping, setOtherIsTyping] = useState(false);
    const [conversations, setConversations] = useState([]);

    const wsRef = useRef(null);
    const scrollRef = useRef(null);
    const recipientIdRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const lastConnectTimeRef = useRef(0);
    const reconnectTimeoutRef = useRef(null);

    useEffect(() => { recipientIdRef.current = recipientId; }, [recipientId]);

    const fetchHistory = useCallback(async (uid, rid) => {
        if (!uid || !rid) return;
        try {
            const token = localStorage.getItem('accessToken');
            if (!token) {
                console.warn("[CHAT] Không tìm thấy token, không thể lấy lịch sử.");
                return;
            }
            const res = await axios.get(`${BACKEND_URL}/api/chat/history/${uid}/${rid}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessages(res.data || []);
        } catch (e) {
            console.error("[CHAT] Lỗi fetchHistory:", e.response?.status, e.message);
        }
    }, []);

    const fetchConversations = useCallback(async () => {
        const uid = localStorage.getItem('userId');
        if (!uid) return;
        try {
            const token = localStorage.getItem('accessToken');
            if (!token) return;
            const res = await axios.get(`${BACKEND_URL}/api/chat/conversations/${uid}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setConversations(res.data || []);
        } catch (e) {
            console.error("[CHAT] Lỗi fetchConversations:", e.response?.status, e.message);
        }
    }, []);

    useEffect(() => {
        if (open) {
            const currentId = localStorage.getItem('userId');
            const currentRole = localStorage.getItem('role');
            setUserId(currentId);
            setRole(currentRole);

            const userRoleUpper = currentRole ? currentRole.toUpperCase() : "";
            if (userRoleUpper === 'ADMIN') {
                fetchConversations();
                axios.get(`${BACKEND_URL}/users/all`).then(res => {
                    const allUsers = res.data?.userList || [];
                    setUserList(allUsers.filter(u => String(u.id) !== String(currentId)));
                });
            } else {
                // Đối với User, chúng ta sẽ để họ chọn giữa Admin và AI
                axios.get(`${BACKEND_URL}/users/all`).then(res => {
                    const admin = (res.data?.userList || []).find(u => (u.role ? u.role.toUpperCase() : "") === 'ADMIN');
                    if (admin) {
                        const assistants = [
                            { id: AI_BOT_ID, name: 'AI Assistant (Trợ lý ảo)', role: 'AI', thumbnail: 'https://cdn-icons-png.flaticon.com/512/4712/4712035.png' },
                            { id: admin.id, name: 'Quản lý khách sạn (Người thật)', role: 'ADMIN', thumbnail: null }
                        ];
                        setUserList(assistants);
                    }
                });
            }
        }
    }, [open, fetchConversations, fetchHistory]);

    const playNotificationSound = () => {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3');
        audio.play().catch(() => { });
    };

    const connect = useCallback(() => {
        const uid = localStorage.getItem('userId');
        if (!uid || wsRef.current || uid === 'null' || uid === 'undefined') {
            console.error("[CHAT] Không thể kết nối: UserId không hợp lệ", uid);
            return;
        }

        console.log("[CHAT] Đang kết nối Socket cho User:", uid);
        const ws = new WebSocket(BACKEND_WS);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log("[CHAT] WebSocket Open");
            ws.send(stompFrame('CONNECT', { 'accept-version': '1.2,1.1', 'host': 'localhost' }));
        };

        ws.onmessage = ({ data }) => {
            const frame = parseFrame(data);
            if (frame.command === 'CONNECTED') {
                setConn(true);
                const destination = `/queue/user.${uid}`;
                console.log("[CHAT] Connected. Đang đăng ký nhận tin tại:", destination);
                ws.send(stompFrame('SUBSCRIBE', { id: 'sub-0', destination: destination }));
            }
            if (frame.command === 'MESSAGE') {
                try {
                    const msg = JSON.parse(frame.body);
                    const rid = recipientIdRef.current;
                    const uid = localStorage.getItem('userId');

                    if (msg.type === 'TYPING') {
                        if (String(msg.senderId) === String(rid)) {
                            setOtherIsTyping(msg.isTyping);
                        }
                        return;
                    }

                    const isSentByMeToCurrent = (String(msg.senderId) === String(uid) && String(msg.recipientId) === String(rid));
                    const isReceivedFromCurrent = (String(msg.senderId) === String(rid) && String(msg.recipientId) === String(uid));

                    if (rid && (isSentByMeToCurrent || isReceivedFromCurrent)) {
                        setMessages(prev => [...prev, msg]);
                        if (isReceivedFromCurrent) playNotificationSound();
                    } else if (isReceivedFromCurrent || (String(msg.recipientId) === String(uid))) {
                        playNotificationSound();
                        if ((role ? role.toUpperCase() : "") === 'ADMIN') fetchConversations();
                    }
                } catch (_) { }
            }
        };
        ws.onclose = () => {
            console.log("[CHAT] WebSocket Closed");
            setConn(false);
            wsRef.current = null;
        };
    }, [role, fetchConversations]);

    useEffect(() => {
        if (open && userId && !connected) {
            const now = Date.now();
            const timeSinceLastConnect = now - lastConnectTimeRef.current;
            const delay = timeSinceLastConnect < 5000 ? 3000 : 0;

            if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = setTimeout(() => {
                lastConnectTimeRef.current = Date.now();
                connect();
            }, delay);
        }
        return () => {
            if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        };
    }, [open, userId, connected, connect]);

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }, [messages, otherIsTyping]);

    const sendTypingStatus = (status) => {
        if (!wsRef.current || !connected || !recipientId) return;
        wsRef.current.send(stompFrame('SEND', { destination: '/app/chat.typing' }, JSON.stringify({
            senderId: userId,
            recipientId: recipientId,
            isTyping: status
        })));
    };

    const handleInputChange = (e) => {
        setInput(e.target.value);
        if (!isTyping) {
            setIsTyping(true);
            sendTypingStatus(true);
        }
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            sendTypingStatus(false);
        }, 2000);
    };

    const sendHumanMessage = () => {
        const trimmed = input.trim();
        const currentUid = localStorage.getItem('userId');

        if (!trimmed || !wsRef.current || !connected || !recipientId) return;

        const chatMsg = { senderId: currentUid, recipientId, content: trimmed, timestamp: new Date().toISOString() };
        wsRef.current.send(stompFrame('SEND', { destination: '/app/chat.sendMessage' }, JSON.stringify(chatMsg)));

        setInput('');
        setIsTyping(false);
        sendTypingStatus(false);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };

    const getChatPartner = (conv) => {
        const partnerId = String(conv.senderId) === String(userId) ? conv.recipientId : conv.senderId;
        return userList.find(u => String(u.id) === String(partnerId)) || { name: 'Người dùng', id: partnerId };
    };

    const handleButtonClick = () => {
        const uid = localStorage.getItem('userId');
        if (!uid || uid === 'null' || uid === 'undefined') {
            message.warning('Vui lòng đăng nhập để sử dụng chức năng chat!');
            return;
        }
        setOpen(true);
    };

    return (
        <>
            <div className="chat-floating-button">
                <Badge dot={connected} status={connected ? 'processing' : 'default'} offset={[-5, 5]}>
                    <Button type="primary" shape="circle" icon={<MessageOutlined style={{ fontSize: '24px' }} />} size="large" onClick={handleButtonClick} className="pulse-button" />
                </Badge>
            </div>

            <Drawer
                title={
                    <div className="chat-header">
                        {((role ? role.toUpperCase() : "") === 'ADMIN' || ((role ? role.toUpperCase() : "") !== 'ADMIN' && recipientId)) && recipientId && (<ArrowLeftOutlined onClick={() => setRecipientId(null)} className="back-button" />)}
                        <Avatar src={recipientId === AI_BOT_ID ? 'https://cdn-icons-png.flaticon.com/512/4712/4712035.png' : null} icon={<UserOutlined />} className="header-avatar" />
                        <div className="header-info">
                            <div className="header-name">{recipientId ? recipientName : 'Hộp thư hỗ trợ'}</div>
                            <div className={`header-status ${connected ? 'online' : 'offline'}`}>
                                {connected ? (otherIsTyping ? 'đang nhập...' : 'Đang trực tuyến') : 'Ngoại tuyến'}
                            </div>
                        </div>
                    </div>
                }
                placement="right" onClose={() => setOpen(false)} open={open} width={420} className="chat-drawer"
                footer={recipientId && (
                    <div className="chat-footer">
                        <Input
                            placeholder="Viết tin nhắn..." value={input} onChange={handleInputChange}
                            onPressEnter={sendHumanMessage}
                            suffix={<SendOutlined onClick={sendHumanMessage} className="send-icon" />}
                        />
                    </div>
                )}
            >
                <div className="chat-content-body">
                    {recipientId ? (
                        <div className="chat-messages-container" ref={scrollRef}>
                            {messages.map((item, idx) => {
                                const isMe = String(item.senderId) === String(userId);
                                return (
                                    <div key={idx} className={`message-bubble-wrapper ${isMe ? 'me' : 'them'}`}>
                                        {!isMe && <Avatar src={item.senderId === AI_BOT_ID ? 'https://cdn-icons-png.flaticon.com/512/4712/4712035.png' : null} icon={<UserOutlined />} size="small" className="msg-avatar" />}
                                        <div className="message-bubble">
                                            <div className="message-text">{item.content}</div>
                                            <div className="message-meta">{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                        </div>
                                    </div>
                                );
                            })}
                            {otherIsTyping && (
                                <div className="message-bubble-wrapper them">
                                    <div className="typing-indicator">
                                        <span></span><span></span><span></span>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (role ? role.toUpperCase() : "") === 'ADMIN' ? (
                        <div className="admin-conversation-list">
                            <div className="list-title">Cuộc trò chuyện gần đây</div>
                            <List dataSource={conversations} renderItem={conv => {
                                const partner = getChatPartner(conv);
                                return (
                                    <div className="conversation-card" onClick={() => {
                                        setRecipientId(partner.id);
                                        setRecipientName(partner.name || partner.email);
                                        fetchHistory(userId, partner.id);
                                    }}>
                                        <Avatar src={partner.thumbnail} icon={<UserOutlined />} size="large" />
                                        <div className="conv-details">
                                            <div className="conv-top">
                                                <span className="partner-name">{partner.name || partner.email}</span>
                                                <span className="conv-time">{new Date(conv.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                            <div className="conv-last-msg">
                                                {String(conv.senderId) === String(userId) ? 'Bạn: ' : ''}{conv.content}
                                            </div>
                                        </div>
                                    </div>
                                );
                            }} />
                            {conversations.length === 0 && <div className="empty-state">Chưa có tin nhắn nào</div>}
                        </div>
                    ) : (
                        <div className="user-selection-list">
                            <div className="list-title">Bạn muốn trò chuyện với ai?</div>
                            <List dataSource={userList} renderItem={user => (
                                <div className="conversation-card" onClick={() => {
                                    setRecipientId(user.id);
                                    setRecipientName(user.name);
                                    fetchHistory(userId, user.id);
                                }}>
                                    <Avatar src={user.thumbnail} icon={<UserOutlined />} size="large" />
                                    <div className="conv-details">
                                        <div className="partner-name">{user.name}</div>
                                        <div className="conv-last-msg">{user.role === 'AI' ? 'Hỗ trợ 24/7 bằng trí tuệ nhân tạo' : 'Hỗ trợ trực tiếp từ nhân viên'}</div>
                                    </div>
                                </div>
                            )} />
                        </div>
                    )}
                </div>
            </Drawer>
        </>
    );
};

export default Chat;

