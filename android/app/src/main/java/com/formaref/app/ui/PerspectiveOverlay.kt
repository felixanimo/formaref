package com.formaref.app.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.rotate
import com.formaref.app.model.PerspectiveMode
import com.formaref.app.model.SceneState
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.tan

/**
 * Draws mathematically linked 1-Point, 2-Point, and 3-Point perspective guides
 * (horizon line + vanishing point rays) directly over the 3D viewport so artists
 * can match perspective grids in their drawing app.
 */
@Composable
fun PerspectiveOverlay(state: SceneState, modifier: Modifier = Modifier) {
    if (!state.showPerspectiveLines || state.perspectiveMode == PerspectiveMode.ORTHO) return

    Canvas(modifier = modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height
        val cx = w * 0.5f
        val cy = h * 0.5f

        val fovRad = Math.toRadians(state.fov.toDouble()).toFloat()
        val focalPx = (h * 0.5f) / tan(fovRad * 0.5f).coerceAtLeast(0.15f)

        val effPitch = when (state.perspectiveMode) {
            PerspectiveMode.ONE_POINT, PerspectiveMode.TWO_POINT -> 0f
            else -> state.pitch
        }
        val effRoll = when (state.perspectiveMode) {
            PerspectiveMode.ONE_POINT, PerspectiveMode.TWO_POINT -> 0f
            else -> state.roll
        }
        val pitchRad = Math.toRadians(effPitch.toDouble()).toFloat()
        val horizonY = cy + tan(pitchRad) * focalPx
        val dash = PathEffect.dashPathEffect(floatArrayOf(12f, 8f), 0f)

        rotate(degrees = -effRoll, pivot = Offset(cx, cy)) {
            // Horizon / Eye-Level Line
            drawLine(
                color = StudioColors.HorizonLine,
                start = Offset(-w, horizonY),
                end = Offset(w * 2f, horizonY),
                strokeWidth = 2f,
                pathEffect = dash
            )

            when (state.perspectiveMode) {
                PerspectiveMode.ONE_POINT -> {
                    val vp = Offset(cx, horizonY)
                    drawCircle(color = StudioColors.Accent, radius = 6f, center = vp)
                    for (deg in 0 until 360 step 22) {
                        val rad = Math.toRadians(deg.toDouble()).toFloat()
                        drawLine(
                            color = StudioColors.GuideRay,
                            start = vp,
                            end = Offset(vp.x + cos(rad) * w * 1.4f, vp.y + sin(rad) * h * 1.4f),
                            strokeWidth = 1.2f
                        )
                    }
                }

                PerspectiveMode.TWO_POINT -> {
                    val yawMod = ((state.yaw % 90f) + 90f) % 90f
                    val a1 = Math.toRadians(yawMod.coerceIn(10f, 80f).toDouble()).toFloat()
                    val a2 = (Math.PI.toFloat() * 0.5f) - a1
                    val vpLeft = Offset(cx - focalPx / tan(a1), horizonY)
                    val vpRight = Offset(cx + focalPx / tan(a2), horizonY)

                    val raySteps = listOf(-0.6f, -0.35f, -0.15f, 0.15f, 0.35f, 0.6f)
                    for (r in raySteps) {
                        val targetY = horizonY + r * h * 1.2f
                        drawLine(StudioColors.GuideRay, vpLeft, Offset(w * 1.2f, targetY), 1.1f)
                        drawLine(StudioColors.GuideRay, vpRight, Offset(-w * 0.2f, targetY), 1.1f)
                    }
                    // Strict vertical parallel reference lines
                    for (frac in listOf(0.25f, 0.5f, 0.75f)) {
                        drawLine(
                            color = StudioColors.GuideRay.copy(alpha = 0.25f),
                            start = Offset(w * frac, 0f),
                            end = Offset(w * frac, h),
                            strokeWidth = 1f
                        )
                    }
                }

                PerspectiveMode.THREE_POINT -> {
                    val yawMod = ((state.yaw % 90f) + 90f) % 90f
                    val a1 = Math.toRadians(yawMod.coerceIn(12f, 78f).toDouble()).toFloat()
                    val a2 = (Math.PI.toFloat() * 0.5f) - a1
                    val vpLeft = Offset(cx - focalPx / tan(a1), horizonY)
                    val vpRight = Offset(cx + focalPx / tan(a2), horizonY)

                    for (r in listOf(-0.45f, -0.2f, 0.2f, 0.45f)) {
                        drawLine(StudioColors.GuideRay, vpLeft, Offset(w * 1.2f, horizonY + r * h), 1.0f)
                        drawLine(StudioColors.GuideRay, vpRight, Offset(-w * 0.2f, horizonY + r * h), 1.0f)
                    }

                    // 3rd Vertical Vanishing Point (Nadir or Zenith)
                    if (abs(effPitch) > 3f) {
                        val vp3Y = cy - focalPx / tan(pitchRad).coerceIn(-4f, 4f)
                        val vp3 = Offset(cx, vp3Y)
                        for (xFrac in listOf(0.15f, 0.32f, 0.5f, 0.68f, 0.85f)) {
                            val endY = if (vp3Y < cy) h * 1.2f else -h * 0.2f
                            drawLine(
                                color = StudioColors.HorizonLine.copy(alpha = 0.35f),
                                start = vp3,
                                end = Offset(w * xFrac, endY),
                                strokeWidth = 1.2f
                            )
                        }
                    }
                }

                PerspectiveMode.ORTHO -> Unit
            }
        }
    }
}
