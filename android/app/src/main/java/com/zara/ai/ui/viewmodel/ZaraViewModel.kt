package com.zara.ai.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.zara.ai.ZaraApplication
import com.zara.ai.data.local.entity.ChatMessageEntity
import com.zara.ai.data.local.entity.MemoryEntity
import com.zara.ai.data.repository.ZaraRepository
import com.zara.ai.utils.NetworkMonitor
import com.zara.ai.utils.SpeechToTextManager
import com.zara.ai.utils.TtsManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class ZaraViewModel(application: Application) : AndroidViewModel(application) {
    private val repository: ZaraRepository
    private val networkMonitor = NetworkMonitor(application)
    val sttManager = SpeechToTextManager(application)
    val ttsManager = TtsManager(application)

    val isOnline: StateFlow<Boolean> = networkMonitor.isOnlineFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = networkMonitor.isCurrentlyOnline()
    )

    val messages: StateFlow<List<ChatMessageEntity>>
    val memories: StateFlow<List<MemoryEntity>>

    val currentSessionId = MutableStateFlow("session_main")
    val isProcessing = MutableStateFlow(false)
    val userApiKey = MutableStateFlow("")

    init {
        val db = (application as ZaraApplication).database
        repository = ZaraRepository(db.chatDao(), db.memoryDao(), db.noteDao())

        messages = repository.allMessages.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = emptyList()
        )

        memories = repository.allMemories.stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = emptyList()
        )
    }

    fun sendMessage(text: String) {
        if (text.isBlank()) return
        viewModelScope.launch {
            isProcessing.value = true
            val reply = repository.processUserPrompt(
                prompt = text,
                sessionId = currentSessionId.value,
                isOnline = isOnline.value,
                apiKey = userApiKey.value
            )
            isProcessing.value = false
            ttsManager.speak(reply)
        }
    }

    fun addMemory(text: String) {
        viewModelScope.launch {
            repository.addMemory(text)
        }
    }

    fun deleteMemory(id: String) {
        viewModelScope.launch {
            repository.deleteMemory(id)
        }
    }

    fun clearAllData() {
        viewModelScope.launch {
            repository.clearAllData()
        }
    }

    override fun onCleared() {
        super.onCleared()
        ttsManager.shutdown()
    }
}
