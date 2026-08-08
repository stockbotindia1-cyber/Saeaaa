package com.zara.ai.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "chat_messages")
data class ChatMessageEntity(
    @PrimaryKey
    val id: String,
    val sessionId: String,
    val sender: String, // "user", "zara", "zoya"
    val text: String,
    val timestamp: Long = System.currentTimeMillis()
)
