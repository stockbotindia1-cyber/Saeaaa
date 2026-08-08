package com.zara.ai.data.repository

import com.zara.ai.data.local.dao.ChatDao
import com.zara.ai.data.local.dao.MemoryDao
import com.zara.ai.data.local.dao.NoteDao
import com.zara.ai.data.local.entity.ChatMessageEntity
import com.zara.ai.data.local.entity.MemoryEntity
import com.zara.ai.data.local.entity.NoteEntity
import com.zara.ai.data.remote.Content
import com.zara.ai.data.remote.GeminiApiService
import com.zara.ai.data.remote.GeminiRequest
import com.zara.ai.data.remote.Part
import com.zara.ai.data.remote.SystemInstruction
import com.zara.ai.domain.OfflineKnowledgeManager
import kotlinx.coroutines.flow.Flow
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.UUID

class ZaraRepository(
    private val chatDao: ChatDao,
    private val memoryDao: MemoryDao,
    private val noteDao: NoteDao
) {
    val allMessages: Flow<List<ChatMessageEntity>> = chatDao.getAllMessages()
    val allMemories: Flow<List<MemoryEntity>> = memoryDao.getAllMemories()
    val allNotes: Flow<List<NoteEntity>> = noteDao.getAllNotes()

    private val apiService: GeminiApiService by lazy {
        Retrofit.Builder()
            .baseUrl("https://generativelanguage.googleapis.com/")
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(GeminiApiService::class.java)
    }

    suspend fun processUserPrompt(
        prompt: String,
        sessionId: String,
        isOnline: Boolean,
        apiKey: String
    ): String {
        // Save user message to Room DB
        val userMsg = ChatMessageEntity(
            id = UUID.randomUUID().toString(),
            sessionId = sessionId,
            sender = "user",
            text = prompt
        )
        chatDao.insertMessage(userMsg)

        // Memory auto-extraction check
        val lower = prompt.lowercase()
        if (lower.contains("yaad rakhna") || lower.contains("remember") || lower.contains("mera naam")) {
            memoryDao.insertMemory(
                MemoryEntity(
                    id = UUID.randomUUID().toString(),
                    text = prompt
                )
            )
        }

        // Check offline knowledge base
        val offlineAnswer = OfflineKnowledgeManager.queryKnowledge(prompt)

        // Offline mode handling
        if (!isOnline) {
            val responseText = if (offlineAnswer != null) {
                "[Offline Mode] $offlineAnswer"
            } else {
                "[Offline Mode] Net connection nahi hai, lekin aapke saare chats aur memories phone par Room DB me surakshit hain!"
            }

            val zaraMsg = ChatMessageEntity(
                id = UUID.randomUUID().toString(),
                sessionId = sessionId,
                sender = "zara",
                text = responseText
            )
            chatDao.insertMessage(zaraMsg)
            return responseText
        }

        // Online mode via Retrofit
        return try {
            if (apiKey.isBlank()) {
                val fallbackText = offlineAnswer ?: "Haan PK, main yahan hoon! Bolo kya baat hai."
                chatDao.insertMessage(
                    ChatMessageEntity(
                        id = UUID.randomUUID().toString(),
                        sessionId = sessionId,
                        sender = "zara",
                        text = fallbackText
                    )
                )
                return fallbackText
            }

            val systemPrompt = "You are Zara, a fast, natural, highly intelligent feminine AI assistant and Android Personal AI Agent created by PK. Speak in warm Hindi/Hinglish."
            val request = GeminiRequest(
                contents = listOf(Content(parts = listOf(Part(text = prompt)))),
                systemInstruction = SystemInstruction(parts = listOf(Part(text = systemPrompt)))
            )

            val apiResponse = apiService.generateContent(apiKey, request)
            val reply = apiResponse.body()?.candidates?.firstOrNull()?.content?.parts?.firstOrNull()?.text
                ?: (offlineAnswer ?: "Haan PK, main sun rahi hoon!")

            chatDao.insertMessage(
                ChatMessageEntity(
                    id = UUID.randomUUID().toString(),
                    sessionId = sessionId,
                    sender = "zara",
                    text = reply
                )
            )
            reply
        } catch (e: Exception) {
            val errReply = offlineAnswer ?: "Net connection slow hai. Message locally save ho gaya hai."
            chatDao.insertMessage(
                ChatMessageEntity(
                    id = UUID.randomUUID().toString(),
                    sessionId = sessionId,
                    sender = "zara",
                    text = errReply
                )
            )
            errReply
        }
    }

    suspend fun addMemory(text: String) {
        memoryDao.insertMemory(
            MemoryEntity(
                id = UUID.randomUUID().toString(),
                text = text
            )
        )
    }

    suspend fun deleteMemory(id: String) {
        memoryDao.deleteMemory(id)
    }

    suspend fun clearAllData() {
        chatDao.clearAllMessages()
        memoryDao.clearAllMemories()
    }
}
