package com.formaref.app

import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import com.formaref.app.pip.PipController

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null

    private val openDocumentLauncher = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        val cb = fileUploadCallback
        fileUploadCallback = null
        if (cb != null) {
            cb.onReceiveValue(if (uri != null) arrayOf(uri) else null)
        }
    }

    private val pipReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action != PipController.ACTION_PIP_CONTROL) return
            val js = when (intent.getStringExtra(PipController.EXTRA_COMMAND)) {
                PipController.CMD_ROTATE_LEFT -> "window.FormaNativeBridge?.rotateYaw(-30)"
                PipController.CMD_ROTATE_RIGHT -> "window.FormaNativeBridge?.rotateYaw(30)"
                PipController.CMD_CYCLE_SHADE -> "window.FormaNativeBridge?.cycleShading()"
                PipController.CMD_FLIP_LIGHT -> "window.FormaNativeBridge?.flipLight()"
                else -> null
            }
            if (js != null && ::webView.isInitialized) {
                webView.evaluateJavascript(js, null)
            }
        }
    }

    inner class AndroidHostBridge {
        @JavascriptInterface
        fun enterPip() {
            runOnUiThread {
                PipController.enterPip(this@MainActivity, portraitRatio = true)
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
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

        // Serves bundled studio HTML/JS/Three.js/.glb/.vrm 100% offline with clean HTTPS origin
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#111214"))
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = false
                allowContentAccess = true
                mediaPlaybackRequiresUserGesture = false
                cacheMode = WebSettings.LOAD_DEFAULT
            }

            addJavascriptInterface(AndroidHostBridge(), "AndroidHost")

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    fileUploadCallback?.onReceiveValue(null)
                    fileUploadCallback = filePathCallback
                    openDocumentLauncher.launch(arrayOf("*/*"))
                    return true
                }
            }

            loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
        }

        setContentView(webView)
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
        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "window.FormaNativeBridge?.setAndroidPipMode($isInPictureInPictureMode)",
                null
            )
        }
    }

    override fun onDestroy() {
        unregisterReceiver(pipReceiver)
        fileUploadCallback?.onReceiveValue(null)
        if (::webView.isInitialized) {
            webView.destroy()
        }
        super.onDestroy()
    }
}
