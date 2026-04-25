document.addEventListener('DOMContentLoaded', async () => {
    // 1. Initialize Modules
    window.wellnessTracker = new window.WellnessTracker();
    const chatEngine = new window.ChatEngine();
    await chatEngine.init();

    // 2. DOM Elements
    const themeBtn = document.getElementById('theme-toggle');
    const newChatBtn = document.getElementById('new-chat-btn');
    const chatHistoryList = document.getElementById('chat-history-list');
    
    const chatWindow = document.getElementById('chat-window');
    const welcomeScreen = document.getElementById('welcome-screen');
    const messagesContainer = document.getElementById('messages-container');
    const typingIndicator = document.getElementById('typing-indicator');
    
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    
    const quickSuggestions = document.querySelectorAll('.suggestion-btn');
    
    // Mobile Overlays
    const leftSidebar = document.getElementById('left-sidebar');
    const rightSidebar = document.getElementById('right-sidebar');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileTrackerBtn = document.getElementById('mobile-tracker-toggle');
    const closeTrackerBtn = document.getElementById('close-tracker-btn');

    // 3. State Setup
    let currentChatId = window.StorageManager.getCurrentChatId();
    loadTheme();
    renderChatHistory();
    loadCurrentChat();

    // 4. Theme handling
    themeBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        window.StorageManager.setTheme(newTheme);
    });

    function loadTheme() {
        const theme = window.StorageManager.getTheme();
        document.documentElement.setAttribute('data-theme', theme);
    }

    // 5. Chat History Management
    function renderChatHistory() {
        chatHistoryList.innerHTML = '';
        const chats = window.StorageManager.getChats();
        
        // Sort by updatedAt descending
        const sortedChats = Object.values(chats).sort((a, b) => b.updatedAt - a.updatedAt);
        
        sortedChats.forEach(chat => {
            const div = document.createElement('div');
            div.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
            div.innerText = chat.title;
            div.onclick = () => switchChat(chat.id);
            chatHistoryList.appendChild(div);
        });
    }

    function switchChat(chatId) {
        currentChatId = chatId;
        window.StorageManager.setCurrentChatId(chatId);
        loadCurrentChat();
        renderChatHistory(); // update active class
        if(window.innerWidth <= 768) leftSidebar.classList.remove('show');
    }

    newChatBtn.addEventListener('click', () => {
        const newId = window.StorageManager.createChat();
        switchChat(newId);
    });

    function loadCurrentChat() {
        messagesContainer.innerHTML = '';
        const chat = window.StorageManager.getChat(currentChatId);
        
        if (!chat || chat.messages.length === 0) {
            welcomeScreen.style.display = 'flex';
            messagesContainer.style.display = 'none';
        } else {
            welcomeScreen.style.display = 'none';
            messagesContainer.style.display = 'flex';
            chat.messages.forEach(msg => appendMessageUI(msg.text, msg.sender, false));
            scrollToBottom();
        }
    }

    // 6. Messaging UI
    function appendMessageUI(content, sender, animate = true) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;
        
        let icon = sender === 'bot' ? '🌱' : '<i class="fas fa-user"></i>';
        
        msgDiv.innerHTML = `
            <div class="avatar">${icon}</div>
            <div class="message-bubble">${content}</div>
        `;

        if (!animate) {
            msgDiv.style.animation = 'none';
        }

        messagesContainer.appendChild(msgDiv);
        scrollToBottom();
        return msgDiv;
    }

    function scrollToBottom() {
        chatWindow.scrollTo({
            top: chatWindow.scrollHeight,
            behavior: 'smooth'
        });
    }

    function hideWelcomeScreen() {
        if (welcomeScreen.style.display !== 'none') {
            welcomeScreen.style.display = 'none';
            messagesContainer.style.display = 'flex';
        }
    }

    // 7. Input Handling
    async function handleSend(text) {
        if (!text.trim()) return;

        hideWelcomeScreen();
        
        // 1. Save and UI for user message
        window.StorageManager.addMessage(currentChatId, { sender: 'user', text });
        appendMessageUI(text, 'user');
        
        // Disable input
        chatInput.value = '';
        chatInput.disabled = true;
        sendBtn.disabled = true;
        
        // Show typing indicator
        typingIndicator.classList.remove('hidden');
        chatWindow.appendChild(typingIndicator); // move to bottom
        scrollToBottom();

        // 2. Process Bot Response (Simulate slight delay for realism)
        setTimeout(async () => {
            const botData = await chatEngine.getBotResponse(text, currentChatId);
            
            // Save intent to context
            if (botData.intent) {
                 window.StorageManager.updateChat(currentChatId, { lastIntent: botData.intent });
            }

            // Save and UI for bot message
            window.StorageManager.addMessage(currentChatId, { sender: 'bot', text: botData.html, isHtml: true });
            
            typingIndicator.classList.add('hidden');
            appendMessageUI(botData.html, 'bot');
            
            // Refresh history in case title changed
            renderChatHistory();
            
            // Re-enable input
            chatInput.disabled = false;
            sendBtn.disabled = false;
            chatInput.focus();
        }, 600 + Math.random() * 500); // 600-1100ms delay
    }

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSend(chatInput.value);
    });

    quickSuggestions.forEach(btn => {
        btn.addEventListener('click', () => {
            const query = btn.getAttribute('data-query');
            handleSend(query);
        });
    });

    // 8. Mobile Interactions
    mobileMenuBtn?.addEventListener('click', () => {
        leftSidebar.classList.toggle('show');
        rightSidebar.classList.remove('show');
    });

    mobileTrackerBtn?.addEventListener('click', () => {
        rightSidebar.classList.add('show');
        leftSidebar.classList.remove('show');
    });

    closeTrackerBtn?.addEventListener('click', () => {
        rightSidebar.classList.remove('show');
    });

    // Close sidebars on outside click mobile
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
            if (!leftSidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                leftSidebar.classList.remove('show');
            }
            if (!rightSidebar.contains(e.target) && !mobileTrackerBtn.contains(e.target) && !e.target.closest('.tracker-section')) {
               // Ignore click inside tracker to avoid accidental close
               if(!e.target.closest('.right-sidebar')) rightSidebar.classList.remove('show');
            }
        }
    });
});
