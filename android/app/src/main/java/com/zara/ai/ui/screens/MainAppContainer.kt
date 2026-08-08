package com.zara.ai.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zara.ai.ui.theme.*
import com.zara.ai.ui.viewmodel.ZaraViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainAppContainer(viewModel: ZaraViewModel) {
    var selectedTab by remember { mutableStateOf(0) } // 0: Assistant, 1: Chat, 2: Settings
    val isOnline by viewModel.isOnline.collectAsState()
    val messages by viewModel.messages.collectAsState()
    val memories by viewModel.memories.collectAsState()
    val isProcessing by viewModel.isProcessing.collectAsState()
    val isListening by viewModel.sttManager.isListening.collectAsState()

    var inputText by remember { mutableStateOf("") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("Zara AI", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = TextWhite)
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(8.dp)
                                    .clip(CircleShape)
                                    .background(if (isOnline) PrimaryEmerald else Color(0xFFF59E0B))
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = if (isOnline) "Online • Created by PK" else "Offline Mode • Local Room DB",
                                fontSize = 11.sp,
                                color = TextMuted
                            )
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = BackgroundDark)
            )
        },
        bottomBar = {
            NavigationBar(containerColor = CardBackground) {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = { Icon(Icons.Default.Mic, contentDescription = "Voice Assistant") },
                    label = { Text("Voice") }
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = { Icon(Icons.Default.Chat, contentDescription = "Chat") },
                    label = { Text("Chats") }
                )
                NavigationBarItem(
                    selected = selectedTab == 2,
                    onClick = { selectedTab = 2 },
                    icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                    label = { Text("Settings") }
                )
            }
        },
        containerColor = BackgroundDark
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            when (selectedTab) {
                0 -> VoiceAssistantScreen(
                    viewModel = viewModel,
                    isListening = isListening,
                    isProcessing = isProcessing,
                    onVoiceClick = {
                        if (isListening) {
                            viewModel.sttManager.stopListening()
                        } else {
                            viewModel.sttManager.startListening { text ->
                                viewModel.sendMessage(text)
                            }
                        }
                    }
                )
                1 -> ChatListScreen(
                    messages = messages,
                    inputText = inputText,
                    onInputTextChange = { inputText = it },
                    onSend = {
                        if (inputText.isNotBlank()) {
                            viewModel.sendMessage(inputText)
                            inputText = ""
                        }
                    }
                )
                2 -> SettingsScreen(
                    memoriesCount = memories.size,
                    isOnline = isOnline,
                    onClearData = { viewModel.clearAllData() }
                )
            }
        }
    }
}

@Composable
fun VoiceAssistantScreen(
    viewModel: ZaraViewModel,
    isListening: Boolean,
    isProcessing: Boolean,
    onVoiceClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text("Zara Personal AI", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = TextWhite)
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = if (isListening) "Listening... Speak naturally" else if (isProcessing) "Thinking..." else "Tap orb to speak or ask anything",
            fontSize = 13.sp,
            color = TextMuted
        )

        Spacer(modifier = Modifier.height(48.dp))

        // Glowing Voice Orb Button
        Box(
            modifier = Modifier
                .size(160.dp)
                .clip(CircleShape)
                .background(
                    Brush.radialGradient(
                        colors = if (isListening) listOf(PrimaryPink, PrimaryViolet) else listOf(PrimaryViolet, CardBackground)
                    )
                )
                .clickable { onVoiceClick() },
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = if (isListening) Icons.Default.GraphicEq else Icons.Default.Mic,
                contentDescription = "Voice Orb",
                tint = TextWhite,
                modifier = Modifier.size(64.dp)
            )
        }

        Spacer(modifier = Modifier.height(48.dp))

        Card(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, CardBorder, RoundedCornerShape(16.dp)),
            colors = CardDefaults.cardColors(containerColor = CardBackground)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Try saying:", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = PrimaryViolet)
                Spacer(modifier = Modifier.height(6.dp))
                Text("• 'Zara, mera naam Rahul yaad rakhna'", fontSize = 12.sp, color = TextWhite)
                Text("• 'What is gravity?' (Works Offline)", fontSize = 12.sp, color = TextWhite)
                Text("• 'Open YouTube / Notes app'", fontSize = 12.sp, color = TextWhite)
            }
        }
    }
}

@Composable
fun ChatListScreen(
    messages: List<com.zara.ai.data.local.entity.ChatMessageEntity>,
    inputText: String,
    onInputTextChange: (String) -> Unit,
    onSend: () -> Unit
) {
    Column(modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 16.dp),
            reverseLayout = false
        ) {
            items(messages) { msg ->
                val isUser = msg.sender == "user"
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 4.dp),
                    horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
                ) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (isUser) PrimaryViolet else CardBackground)
                            .padding(12.dp)
                    ) {
                        Text(msg.text, fontSize = 14.sp, color = TextWhite)
                    }
                }
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = inputText,
                onValueChange = onInputTextChange,
                placeholder = { Text("Ask Zara something...", fontSize = 13.sp, color = TextMuted) },
                modifier = Modifier.weight(1f),
                shape = RoundedCornerShape(24.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = PrimaryViolet,
                    unfocusedBorderColor = CardBorder,
                    focusedContainerColor = CardBackground,
                    unfocusedContainerColor = CardBackground
                )
            )
            Spacer(modifier = Modifier.width(8.dp))
            IconButton(
                onClick = onSend,
                modifier = Modifier
                    .clip(CircleShape)
                    .background(PrimaryViolet)
            ) {
                Icon(Icons.Default.Send, contentDescription = "Send", tint = TextWhite)
            }
        }
    }
}

@Composable
fun SettingsScreen(
    memoriesCount: Int,
    isOnline: Boolean,
    onClearData: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        Text("Zara AI App Settings", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = TextWhite)
        Spacer(modifier = Modifier.height(16.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(containerColor = CardBackground)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Local Storage & Memory Bank", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = PrimaryViolet)
                Spacer(modifier = Modifier.height(8.dp))
                Text("Stored Memories: $memoriesCount items", fontSize = 13.sp, color = TextWhite)
                Text("Database: Room SQLite (100% Local)", fontSize = 13.sp, color = TextMuted)
                Spacer(modifier = Modifier.height(12.dp))
                Button(
                    onClick = onClearData,
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFEF4444))
                ) {
                    Text("Clear All Local Data", color = TextWhite)
                }
            }
        }
    }
}
