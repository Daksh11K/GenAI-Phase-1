class IntentDetector {
    constructor() {
        this.dataset = [];
        this.contextMap = {
            'it': null,
            'that': null,
            'this': null
        };
    }

    async loadDataset() {
        try {
            // Must be run on a local server to avoid CORS
            const response = await fetch('data/health.json');
            this.dataset = await response.json();
            console.log(`Loaded ${this.dataset.length} health intents.`);
        } catch (error) {
            console.error("Failed to load dataset. Make sure you are running a local server (e.g., npm run dev)!", error);
            // Fallback for immediate usage if fetch fails due to CORS and local server isn't run.
            // Ideally we want to prevent this, but graceful error is good.
            this.dataset = [
                {
                   "intent": "fallback_error",
                   "keywords": [],
                   "responses": {
                       "short": "I couldn't load my health knowledge base due to a local file policy.",
                       "points": ["Ensure you run the app using a local web server (like Vite or Live Server)."],
                       "examples": ["Run `npm run dev` in the folder."],
                       "dailyTip": "Servers help secure data!"
                   }
                }
            ];
        }
    }

    normalizeText(text) {
        return text.toLowerCase().replace(/[^\w\s]/gi, '').trim();
    }
    
    // Fuzzy matching helpers
    levenshteinDistance(a, b) {
        const matrix = [];
        for (let i = 0; i <= b.length; i++) { matrix[i] = [i]; }
        for (let j = 0; j <= a.length; j++) { matrix[0][j] = j; }
        for (let i = 1; i <= b.length; i++) {
            for (let j = 1; j <= a.length; j++) {
                if (b.charAt(i - 1) == a.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1));
                }
            }
        }
        return matrix[b.length][a.length];
    }

    isFuzzyMatch(word, targetWord, maxDistance = 1) {
        if (Math.abs(word.length - targetWord.length) > maxDistance) return false;
        return this.levenshteinDistance(word, targetWord) <= maxDistance;
    }

    resolveIntent(query, lastIntent) {
        const normalizedQuery = this.normalizeText(query);
        const tokens = normalizedQuery.split(/\s+/);
        
        // 1. Context check (Pronoun resolution)
        const pronouns = ['it', 'that', 'this'];
        const hasPronoun = tokens.some(t => pronouns.includes(t));
        
        // Check if query is just a follow up like "how to fix it?"
        if (hasPronoun && lastIntent) {
           // We bias towards the last intent if no stronger match is found
           // We will continue matching just in case they said "I don't like it, tell me about sleep"
        }

        let bestMatch = null;
        let highestScore = 0;

        for (const data of this.dataset) {
            let score = 0;
            
            // Check full keyword phrase matches
            for (const keyword of data.keywords) {
                if (normalizedQuery.includes(keyword)) {
                    // Exact phrase match gets high score
                    score += 5;
                }
            }

            // Check individual token matching (Fuzzy)
            for (const token of tokens) {
                // Ignore stop words for matching scoring
                if (['how', 'to', 'what', 'is', 'a', 'the', 'can', 'i', 'my', 'do'].includes(token)) continue;
                
                for (const keyword of data.keywords) {
                    const kwTokens = keyword.split(' ');
                    for (const kwToken of kwTokens) {
                         if (token === kwToken) {
                             score += 2; // Exact token match
                         } else if (token.length > 4 && this.isFuzzyMatch(token, kwToken, 1)) {
                             score += 1; // Fuzzy match (allow 1 typo for words > 4 chars)
                         }
                    }
                }
            }
            
            if (score > highestScore) {
                highestScore = score;
                bestMatch = data;
            }
        }

        // If no strong direct match, rely on context memory
        if (highestScore === 0 && hasPronoun && lastIntent) {
            return this.dataset.find(d => d.intent === lastIntent) || null;
        }

        return bestMatch && highestScore > 0 ? bestMatch : null;
    }
}

window.IntentDetector = IntentDetector;
