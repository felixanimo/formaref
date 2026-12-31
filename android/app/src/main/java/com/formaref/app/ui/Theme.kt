package com.formaref.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object StudioColors {
    val CanvasBg = Color(0xFF111214)
    val PanelBg = Color(0xE8181A1E)
    val SurfaceCard = Color(0xFF21242A)
    val BorderSubtle = Color(0xFF2E323A)
    val TextPrimary = Color(0xFFECEAE4)
    val TextMuted = Color(0xFF9699A2)
    val Accent = Color(0xFFD98A4E)
    val AccentSoft = Color(0x33D98A4E)
    val HorizonLine = Color(0x99D98A4E)
    val GuideRay = Color(0x448AB4D8)
}

private val FormaColorScheme = darkColorScheme(
    primary = StudioColors.Accent,
    onPrimary = Color(0xFF15120F),
    background = StudioColors.CanvasBg,
    surface = StudioColors.SurfaceCard,
    onBackground = StudioColors.TextPrimary,
    onSurface = StudioColors.TextPrimary,
    outline = StudioColors.BorderSubtle
)

@Composable
fun FormaRefTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = FormaColorScheme,
        content = content
    )
}
