package com.zara.ai.domain

data class KnowledgeItem(
    val id: String,
    val category: String,
    val keywords: List<String>,
    val questionPatterns: List<String>,
    val answer: String
)

object OfflineKnowledgeManager {
    val knowledgeBase = listOf(
        KnowledgeItem(
            id = "sci_01",
            category = "Science",
            keywords = listOf("gravity", "gurutvakarshan", "earth", "newton"),
            questionPatterns = listOf("gravity kya hai", "what is gravity", "gurutvakarshan kya hota hai"),
            answer = "Gravity (गुरुत्वाकर्षण) ek aakarshan bal hai jo sabhi mass wali cheezon ko ek doosre ki taraf khinchta hai. Dharti par iska man 9.8 m/s² hota hai."
        ),
        KnowledgeItem(
            id = "sci_02",
            category = "Science",
            keywords = listOf("photosynthesis", "prakash sanshleshan", "plants", "sunlight"),
            questionPatterns = listOf("photosynthesis kya hai", "prakash sanshleshan kya hai"),
            answer = "Photosynthesis vo prakriya hai jisse paudhe sooraj ki roshni, paani aur carbon dioxide ka upyog karke khana (glucose) banate hain aur Oxygen chhodte hain."
        ),
        KnowledgeItem(
            id = "tech_01",
            category = "Technology",
            keywords = listOf("android", "operating system", "google", "mobile os"),
            questionPatterns = listOf("android kya hai", "what is android"),
            answer = "Android ek open-source Linux-based mobile operating system hai jise Google ne develop kiya hai."
        ),
        KnowledgeItem(
            id = "tech_02",
            category = "Technology",
            keywords = listOf("ai", "artificial intelligence", "machine learning"),
            questionPatterns = listOf("ai kya hai", "what is ai", "artificial intelligence kya hai"),
            answer = "Artificial Intelligence (AI) computer science ki vo shakha hai jo machines ko insaan ki tarah sochne, sikhne aur decision lene ke kabil banati hai."
        ),
        KnowledgeItem(
            id = "gen_01",
            category = "General Knowledge",
            keywords = listOf("zara", "creator", "pk", "who created you"),
            questionPatterns = listOf("tumhe kisne banaya", "who created zara"),
            answer = "Mujhe PK ne banaya hai! Main unki dwara viksit ki gayi ek intelligent voice AI assistant aur Android personal agent hoon."
        ),
        KnowledgeItem(
            id = "gen_02",
            category = "General Knowledge",
            keywords = listOf("india", "capital", "delhi", "new delhi"),
            questionPatterns = listOf("india ki capital kya hai", "capital of india"),
            answer = "Bharat (India) ki rajdhani New Delhi (nayi dilli) hai."
        )
    )

    fun queryKnowledge(userQuery: String): String? {
        val q = userQuery.lowercase().trim()
        if (q.isBlank()) return null

        // Pattern matching
        for (item in knowledgeBase) {
            for (pattern in item.questionPatterns) {
                if (q.contains(pattern) || pattern.contains(q)) {
                    return item.answer
                }
            }
        }

        // Keyword score matching
        var bestMatch: KnowledgeItem? = null
        var maxScore = 0

        for (item in knowledgeBase) {
            var score = 0
            for (kw in item.keywords) {
                if (q.contains(kw)) score += 2
            }
            if (score > maxScore && score >= 2) {
                maxScore = score
                bestMatch = item
            }
        }

        return bestMatch?.answer
    }
}
