package com.zara.ai.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "memories")
data class MemoryEntity(
    @PrimaryKey
    val id: String,
    val text: String,
    val category: String = "General",
    val timestamp: Long = System.currentTimeMillis()
)
