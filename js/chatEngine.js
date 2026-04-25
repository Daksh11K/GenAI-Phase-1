class ChatEngine {
    constructor() {
        // Will be initialized by app.js
        this.intentDetector = new IntentDetector();
        this.unknownResponse = "<p>Sorry, I didn’t understand that health topic. Please rephrase or ask about sleep, stress, hydration, nutrition, fitness, or self-care.</p>";
        this.emergencyResponse = "<p style='color: #ef4444; font-weight: bold;'>Please seek immediate professional medical help or contact emergency services (e.g. 911 or your local emergency number).</p>";
        this.emergencyKeywords = ['chest pain', 'heart attack', 'severe depression', 'suicidal', 'kill myself', 'breathing difficulty', 'severe bleeding', 'emergency'];
    }

    async init() {
        await this.intentDetector.loadDataset();
    }

    checkEmergency(query) {
        const normalized = query.toLowerCase();
        return this.emergencyKeywords.some(keyword => normalized.includes(keyword));
    }

    formatResponse(data) {
        let html = `<p>${data.responses.short}</p>`;
        
        if (data.responses.points && data.responses.points.length > 0) {
            html += `<ul>`;
            data.responses.points.forEach(point => {
                html += `<li>${point}</li>`;
            });
            html += `</ul>`;
        }

        if (data.responses.examples && data.responses.examples.length > 0) {
            html += `<b>Examples:</b><ul>`;
            data.responses.examples.forEach(ex => {
                html += `<li>${ex}</li>`;
            });
            html += `</ul>`;
        }

        if (data.responses.dailyTip) {
            html += `<b>Daily Tip:</b><p>${data.responses.dailyTip}</p>`;
        }

        return html;
    }

    async getBotResponse(message, currentChatId) {
        // 1. Check for emergency
        if (this.checkEmergency(message)) {
            return { html: this.emergencyResponse, intent: 'emergency' };
        }

        // 2. Get current chat to know context
        const chat = window.StorageManager.getChat(currentChatId);
        const lastIntent = chat ? chat.lastIntent : null;

        // 3. Detect Intent
        const data = this.intentDetector.resolveIntent(message, lastIntent);

        if (data && data.intent !== 'fallback_error') {
            return {
                html: this.formatResponse(data),
                intent: data.intent
            };
        } else if (data && data.intent === 'fallback_error') {
             // Show error message elegantly if JSON didn't load
             return { html: this.formatResponse(data), intent: null };
        }

        // 4. Unknown handling
        return {
            html: this.unknownResponse,
            intent: null // Resets context so it doesn't get stuck
        };
    }
}

window.ChatEngine = ChatEngine;
