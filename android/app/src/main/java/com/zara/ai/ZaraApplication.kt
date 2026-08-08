package com.zara.ai

import android.app.Application
import com.zara.ai.data.local.ZaraDatabase

class ZaraApplication : Application() {
    val database: ZaraDatabase by lazy { ZaraDatabase.getDatabase(this) }

    override fun onCreate() {
        super.onCreate()
        // Initialize application instance
    }
}
