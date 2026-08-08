package com.zara.ai

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.core.content.ContextCompat
import com.zara.ai.ui.screens.MainAppContainer
import com.zara.ai.ui.theme.ZaraAITheme
import com.zara.ai.ui.viewmodel.ZaraViewModel

class MainActivity : ComponentActivity() {
    private val viewModel: ZaraViewModel by viewModels()

    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted: Boolean ->
        // Permission granted handler
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate()

        // Check Record Audio permission
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }

        setContent {
            ZaraAITheme {
                MainAppContainer(viewModel = viewModel)
            }
        }
    }
}
