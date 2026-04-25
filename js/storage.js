const STORAGE_KEYS = {
    CHATS: 'wellness_chats',
    CURRENT_CHAT_ID: 'wellness_current_chat_id',
    TRACKER: 'wellness_tracker_data',
    THEME: 'theme'
};

const StorageManager = {
    // Theme
    getTheme() {
        return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    },
    setTheme(theme) {
        localStorage.setItem(STORAGE_KEYS.THEME, theme);
    },

    // Chats
    getChats() {
        const chats = localStorage.getItem(STORAGE_KEYS.CHATS);
        return chats ? JSON.parse(chats) : {};
    },
    saveChats(chats) {
        localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(chats));
    },
    
    // Manage Individual Chat
    createChat() {
        const chats = this.getChats();
        const chatId = 'chat_' + Date.now();
        chats[chatId] = {
            id: chatId,
            title: 'New Conversation',
            messages: [],
            lastIntent: null,
            updatedAt: Date.now()
        };
        this.saveChats(chats);
        this.setCurrentChatId(chatId);
        return chatId;
    },
    
    getChat(chatId) {
        const chats = this.getChats();
        return chats[chatId] || null;
    },
    
    updateChat(chatId, data) {
        const chats = this.getChats();
        if (chats[chatId]) {
            chats[chatId] = { ...chats[chatId], ...data, updatedAt: Date.now() };
            this.saveChats(chats);
        }
    },

    addMessage(chatId, message) {
        const chats = this.getChats();
        if (chats[chatId]) {
            chats[chatId].messages.push(message);
            // Update title if it's the first user message
            if (chats[chatId].messages.length === 1 && message.sender === 'user') {
                chats[chatId].title = message.text.substring(0, 30) + (message.text.length > 30 ? '...' : '');
            }
            chats[chatId].updatedAt = Date.now();
            this.saveChats(chats);
        }
    },
    
    // Current Chat state
    getCurrentChatId() {
        let id = localStorage.getItem(STORAGE_KEYS.CURRENT_CHAT_ID);
        if (!id || !this.getChat(id)) {
            id = this.createChat();
        }
        return id;
    },
    setCurrentChatId(chatId) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_CHAT_ID, chatId);
    },

    // Tracker
    getTrackerData() {
        const data = localStorage.getItem(STORAGE_KEYS.TRACKER);
        // Default tracker data structure
        const defaultData = {
            mood: null,
            habits: {
                water: false,
                workout: false,
                sleep: false,
                meditation: false,
                journal: false
            },
            metrics: {
                sleep: '',
                water: '',
                steps: ''
            },
            lastUpdated: new Date().toDateString()
        };
        
        if (data) {
            const parsed = JSON.parse(data);
            // Reset daily if it's a new day
            if (parsed.lastUpdated !== new Date().toDateString()) {
                this.saveTrackerData(defaultData);
                return defaultData;
            }
            return parsed;
        }
        return defaultData;
    },
    saveTrackerData(data) {
        localStorage.setItem(STORAGE_KEYS.TRACKER, JSON.stringify({
            ...data,
            lastUpdated: new Date().toDateString()
        }));
    }
};

window.StorageManager = StorageManager;
