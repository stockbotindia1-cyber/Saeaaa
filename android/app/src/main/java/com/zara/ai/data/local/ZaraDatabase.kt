package com.zara.ai.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.zara.ai.data.local.dao.ChatDao
import com.zara.ai.data.local.dao.MemoryDao
import com.zara.ai.data.local.dao.NoteDao
import com.zara.ai.data.local.entity.ChatMessageEntity
import com.zara.ai.data.local.entity.MemoryEntity
import com.zara.ai.data.local.entity.NoteEntity

@Database(
    entities = [ChatMessageEntity::class, MemoryEntity::class, NoteEntity::class],
    version = 1,
    exportSchema = false
)
abstract class ZaraDatabase : RoomDatabase() {
    abstract fun chatDao(): ChatDao
    abstract fun memoryDao(): MemoryDao
    abstract fun noteDao(): NoteDao

    companion object {
        @Volatile
        private var INSTANCE: ZaraDatabase? = null

        fun getDatabase(context: Context): ZaraDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    ZaraDatabase::class.java,
                    "zara_ai_db"
                ).fallbackToDestructiveMigration().build()
                INSTANCE = instance
                instance
            }
        }
    }
}
