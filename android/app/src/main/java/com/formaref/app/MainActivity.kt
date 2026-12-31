package com.formaref.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.ContextCompat
import com.formaref.app.model.SceneState
import com.formaref.app.pip.PipController
import com.formaref.app.ui.FormaRefTheme
import com.formaref.app.ui.FormaScreen

class MainActivity : ComponentActivity() {

    private var sceneState by mutableStateOf(SceneState())
    private var inPipMode by mutableStateOf(false)

    // Native Android document picker for importing custom .glb / .vrm models on the tablet
    private val importModelLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            val name = uri.lastPathSegment?.substringAfterLast('/') ?: "Custom Model"
            sceneState = sceneState.copy(
                customModelUri = uri,
                customModelName = name
            )
        }
    }

    private val pipReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action != PipController.ACTION_PIP_CONTROL) return
            when (intent.getStringExtra(PipController.EXTRA_COMMAND)) {
                PipController.CMD_ROTATE_LEFT -> {
                    sceneState = sceneState.copy(yaw = sceneState.yaw - 30f)
                }
                PipController.CMD_ROTATE_RIGHT -> {
                    sceneState = sceneState.copy(yaw = sceneState.yaw + 30f)
                }
                PipController.CMD_CYCLE_SHADE -> {
                    sceneState = sceneState.copy(shadingMode = sceneState.shadingMode.next())
                }
                PipController.CMD_FLIP_LIGHT -> {
                    sceneState = sceneState.copy(lightAzimuth = -sceneState.lightAzimuth)
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        ContextCompat.registerReceiver(
            this,
            pipReceiver,
            IntentFilter(PipController.ACTION_PIP_CONTROL),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            setPictureInPictureParams(PipController.buildParams(this))
        }

        setContent {
            FormaRefTheme {
                FormaScreen(
                    state = sceneState,
                    isInPipMode = inPipMode,
                    onStateChange = { sceneState = it },
                    onImportModel = {
                        importModelLauncher.launch(arrayOf("*/*"))
                    },
                    onEnterPip = {
                        PipController.enterPip(this, portraitRatio = true)
                    }
                )
            }
        }
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        if (!isInPictureInPictureMode) {
            PipController.enterPip(this, portraitRatio = true)
        }
    }

    override fun onPictureInPictureModeChanged(
        isInPictureInPictureMode: Boolean,
        newConfig: Configuration
    ) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
        inPipMode = isInPictureInPictureMode
    }

    override fun onDestroy() {
        unregisterReceiver(pipReceiver)
        super.onDestroy()
    }
}
