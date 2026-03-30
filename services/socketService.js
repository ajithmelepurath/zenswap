const Chat = require('../models/Chat');
const Conversation = require('../models/Conversation');
const pushService = require('./pushService');

class SocketService {
    constructor() {
        this.io = null;
        this.userSockets = new Map(); // userId -> Set of socketIds
    }

    initialize(io) {
        this.io = io;

        io.on('connection', (socket) => {
            console.log(`🔌 Socket connected: ${socket.id}`);

            // Authenticate user from session
            const userId = socket.handshake.auth.userId;
            const userName = socket.handshake.auth.userName || 'User';

            if (!userId) {
                console.warn('⚠️ Socket connection without userId');
                socket.disconnect();
                return;
            }

            // Track user's socket
            if (!this.userSockets.has(userId)) {
                this.userSockets.set(userId, new Set());
            }
            this.userSockets.get(userId).add(socket.id);

            console.log(`✅ User ${userId} connected (${this.userSockets.get(userId).size} active connections)`);

            // Broadcast online status
            this.broadcastUserStatus(userId, 'online');

            // Join conversation rooms
            socket.on('join-conversation', (conversationId) => {
                socket.join(`conversation:${conversationId}`);
                console.log(`📥 User ${userId} joined conversation ${conversationId}`);
            });

            // Leave conversation room
            socket.on('leave-conversation', (conversationId) => {
                socket.leave(`conversation:${conversationId}`);
                console.log(`📤 User ${userId} left conversation ${conversationId}`);
            });

            // Send message
            socket.on('send-message', async (data) => {
                try {
                    const { conversationId, message } = data;

                    const conversation = await Conversation.findById(conversationId);
                    if (!conversation) {
                        console.error('Conversation not found:', conversationId);
                        return;
                    }

                    const newMessage = {
                        sender: userId,
                        content: message,
                        timestamp: new Date()
                    };

                    conversation.messages.push(newMessage);
                    await conversation.save();

                    // Identify recipient
                    const recipientId = conversation.participants.find(p => p.toString() !== userId);

                    // Emit to all users in conversation
                    io.to(`conversation:${conversationId}`).emit('new-message', {
                        conversationId,
                        message: {
                            ...newMessage,
                            sender: {
                                _id: userId,
                                name: userName
                            }
                        }
                    });

                    // If recipient is NOT in the conversation room OR not online, send push
                    if (recipientId) {
                        // Check if recipient is online but maybe not in this conversation?
                        // For simplicity, we always send push if they aren't in the conversation room
                        // Expo handles background notifications automatically.
                        await pushService.sendPushNotification(
                            recipientId.toString(),
                            `New Message from ${userName}`,
                            message,
                            { conversationId: conversationId, type: 'message' }
                        );
                    }

                    console.log(`💬 Message sent in conversation ${conversationId}`);
                } catch (error) {
                    console.error('Error sending message:', error);
                    socket.emit('error', { message: 'Failed to send message' });
                }
            });

            // Typing indicator
            socket.on('typing', (data) => {
                const { conversationId, isTyping } = data;
                socket.to(`conversation:${conversationId}`).emit('user-typing', {
                    conversationId,
                    userId,
                    isTyping
                });
            });

            // Mark messages as read
            socket.on('mark-read', async (data) => {
                try {
                    const { conversationId } = data;

                    await Chat.updateMany(
                        { conversationId, sender: { $ne: userId }, read: false },
                        { read: true, readAt: new Date() }
                    );

                    socket.to(`conversation:${conversationId}`).emit('messages-read', {
                        conversationId,
                        readBy: userId
                    });
                } catch (error) {
                    console.error('Error marking messages as read:', error);
                }
            });

            // Disconnect handler
            socket.on('disconnect', () => {
                console.log(`🔌 Socket disconnected: ${socket.id}`);

                if (this.userSockets.has(userId)) {
                    this.userSockets.get(userId).delete(socket.id);

                    // If user has no more active connections, mark as offline
                    if (this.userSockets.get(userId).size === 0) {
                        this.userSockets.delete(userId);
                        this.broadcastUserStatus(userId, 'offline');
                        console.log(`👋 User ${userId} went offline`);
                    }
                }
            });
        });
    }

    // Broadcast user online/offline status
    broadcastUserStatus(userId, status) {
        if (this.io) {
            this.io.emit('user-status', { userId, status });
        }
    }

    // Send notification to specific user
    notifyUser(userId, event, data) {
        if (this.userSockets.has(userId)) {
            const socketIds = Array.from(this.userSockets.get(userId));
            socketIds.forEach(socketId => {
                this.io.to(socketId).emit(event, data);
            });
        }
        
        // Also send push for system notifications/orders
        if (event === 'notification') {
            pushService.sendPushNotification(
                userId.toString(),
                data.title || 'Notification',
                data.message || '',
                data.data || {}
            );
        }
    }

    // Check if user is online
    isUserOnline(userId) {
        return this.userSockets.has(userId) && this.userSockets.get(userId).size > 0;
    }

    // Get online users count
    getOnlineUsersCount() {
        return this.userSockets.size;
    }
}

module.exports = new SocketService();
