package com.formaref.app.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.formaref.app.model.*
import com.formaref.app.render.FilamentViewportView
import kotlin.math.roundToInt

private enum class InspectorTab(val label: String) {
    MODELS("Models"),
    POSE("Pose"),
    CAMERA("Camera")
}

@Composable
fun FormaScreen(
    state: SceneState,
    isInPipMode: Boolean,
    onStateChange: (SceneState) -> Unit,
    onImportModel: () -> Unit,
    onEnterPip: () -> Unit
) {
    var panelOpen by remember { mutableStateOf(true) }
    var zenMode by remember { mutableStateOf(false) }
    var activeTab by remember { mutableStateOf(InspectorTab.MODELS) }

    val latestState by rememberUpdatedState(state)
    val latestOnStateChange by rememberUpdatedState(onStateChange)

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(StudioColors.CanvasBg)
    ) {
        val isCompactWindow = maxWidth < 540.dp

        // Native Google Filament GLB/VRM Viewport
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                FilamentViewportView(
                    context = ctx,
                    onOrbit = { dx, dy ->
                        val s = latestState
                        if (s.lightDragMode) {
                            latestOnStateChange(
                                s.copy(
                                    lightAzimuth = (s.lightAzimuth + dx * 0.45f) % 360f,
                                    lightElevation = (s.lightElevation - dy * 0.35f).coerceIn(-65f, 85f)
                                )
                            )
                        } else {
                            val nextYaw = if (s.perspectiveMode == PerspectiveMode.ONE_POINT) 0f else (s.yaw + dx * 0.45f)
                            val nextPitch = when (s.perspectiveMode) {
                                PerspectiveMode.ONE_POINT, PerspectiveMode.TWO_POINT -> 0f
                                else -> (s.pitch - dy * 0.38f).coerceIn(-75f, 75f)
                            }
                            latestOnStateChange(s.copy(yaw = nextYaw, pitch = nextPitch))
                        }
                    },
                    onZoom = { scale ->
                        val s = latestState
                        latestOnStateChange(s.copy(distance = (s.distance / scale).coerceIn(0.6f, 8.0f)))
                    },
                    onPan = { dx, dy ->
                        val s = latestState
                        val factor = s.distance * 0.0018f
                        latestOnStateChange(
                            s.copy(
                                panX = (s.panX - dx * factor).coerceIn(-1.6f, 1.6f),
                                panY = (s.panY + dy * factor).coerceIn(-1.6f, 1.6f)
                            )
                        )
                    },
                    onDoubleTapReset = {
                        val s = latestState
                        latestOnStateChange(
                            s.copy(
                                yaw = 24f,
                                pitch = if (s.perspectiveMode == PerspectiveMode.TWO_POINT) 0f else -4f,
                                roll = 0f,
                                panX = 0f,
                                panY = 0f,
                                distance = if (s.viewMode == ViewMode.HEAD) 3.0f else 3.6f
                            )
                        )
                    }
                )
            },
            update = { view -> view.applyState(state) }
        )

        PerspectiveOverlay(state = state)

        if (!isInPipMode) {
            if (zenMode) {
                IconButton(
                    onClick = { zenMode = false },
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(16.dp)
                        .background(StudioColors.PanelBg, CircleShape)
                        .border(1.dp, StudioColors.BorderSubtle, CircleShape)
                ) {
                    Icon(Icons.Outlined.Visibility, contentDescription = "Show HUD", tint = StudioColors.TextPrimary)
                }
            } else {
                TopStudioBar(
                    state = state,
                    panelOpen = panelOpen,
                    isCompact = isCompactWindow,
                    onModeChange = { mode ->
                        val defaultModel = if (mode == ViewMode.HEAD) "bust_male" else "mannequin"
                        onStateChange(
                            state.copy(
                                viewMode = mode,
                                activeModelId = defaultModel,
                                customModelUri = null,
                                customModelName = null,
                                distance = if (mode == ViewMode.HEAD) 3.0f else 3.6f,
                                panX = 0f,
                                panY = 0f
                            )
                        )
                    },
                    onCycleShading = { onStateChange(state.copy(shadingMode = state.shadingMode.next())) },
                    onToggleLightDrag = { onStateChange(state.copy(lightDragMode = !state.lightDragMode)) },
                    onImportModel = onImportModel,
                    onEnterPip = onEnterPip,
                    onToggleZen = { zenMode = true },
                    onTogglePanel = { panelOpen = !panelOpen },
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .statusBarsPadding()
                        .padding(horizontal = 14.dp, vertical = 12.dp)
                )

                PerspectivePillBar(
                    state = state,
                    onSelectMode = { mode ->
                        onStateChange(
                            state.copy(
                                perspectiveMode = mode,
                                fov = mode.defaultFov,
                                yaw = if (mode == PerspectiveMode.ONE_POINT) 0f else state.yaw,
                                pitch = when (mode) {
                                    PerspectiveMode.ONE_POINT, PerspectiveMode.TWO_POINT -> 0f
                                    PerspectiveMode.THREE_POINT -> if (state.pitch == 0f) 22f else state.pitch
                                    PerspectiveMode.ORTHO -> state.pitch
                                },
                                roll = if (mode == PerspectiveMode.THREE_POINT) state.roll else 0f
                            )
                        )
                    },
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .navigationBarsPadding()
                        .padding(14.dp)
                )

                AnimatedVisibility(
                    visible = panelOpen && !isCompactWindow,
                    enter = fadeIn() + slideInHorizontally { it / 2 },
                    exit = fadeOut() + slideOutHorizontally { it / 2 },
                    modifier = Modifier
                        .align(Alignment.CenterEnd)
                        .statusBarsPadding()
                        .navigationBarsPadding()
                        .padding(top = 68.dp, bottom = 14.dp, end = 14.dp)
                ) {
                    InspectorDrawer(
                        state = state,
                        activeTab = activeTab,
                        onTabSelected = { activeTab = it },
                        onStateChange = onStateChange
                    )
                }
            }
        }
    }
}

@Composable
private fun TopStudioBar(
    state: SceneState,
    panelOpen: Boolean,
    isCompact: Boolean,
    onModeChange: (ViewMode) -> Unit,
    onCycleShading: () -> Unit,
    onToggleLightDrag: () -> Unit,
    onImportModel: () -> Unit,
    onEnterPip: () -> Unit,
    onToggleZen: () -> Unit,
    onTogglePanel: () -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .background(StudioColors.PanelBg)
            .border(1.dp, StudioColors.BorderSubtle, RoundedCornerShape(14.dp))
            .padding(horizontal = 8.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        SegmentChip("Heads", state.viewMode == ViewMode.HEAD) { onModeChange(ViewMode.HEAD) }
        SegmentChip("Bodies", state.viewMode == ViewMode.BODY) { onModeChange(ViewMode.BODY) }

        Spacer(Modifier.width(4.dp))

        SmallActionPill(state.shadingMode.label, active = false, onClick = onCycleShading)
        SmallActionPill(
            label = if (state.lightDragMode) "Drag: Light" else "Drag: Orbit",
            active = state.lightDragMode,
            onClick = onToggleLightDrag
        )
        SmallActionPill(label = "+ Import", active = false, onClick = onImportModel)
        SmallActionPill(label = "PiP", active = true, onClick = onEnterPip)

        if (!isCompact) {
            IconButton(onClick = onToggleZen, modifier = Modifier.size(32.dp)) {
                Icon(Icons.Outlined.VisibilityOff, "Hide HUD", tint = StudioColors.TextMuted, modifier = Modifier.size(18.dp))
            }
            IconButton(onClick = onTogglePanel, modifier = Modifier.size(32.dp)) {
                Icon(
                    if (panelOpen) Icons.Outlined.ChevronRight else Icons.Outlined.Tune,
                    "Toggle Controls",
                    tint = StudioColors.TextPrimary,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

@Composable
private fun PerspectivePillBar(
    state: SceneState,
    onSelectMode: (PerspectiveMode) -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(StudioColors.PanelBg)
            .border(1.dp, StudioColors.BorderSubtle, RoundedCornerShape(12.dp))
            .padding(horizontal = 6.dp, vertical = 5.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        for (mode in PerspectiveMode.entries) {
            SegmentChip(
                label = mode.label,
                selected = state.perspectiveMode == mode,
                onClick = { onSelectMode(mode) }
            )
        }
    }
}

@Composable
private fun InspectorDrawer(
    state: SceneState,
    activeTab: InspectorTab,
    onTabSelected: (InspectorTab) -> Unit,
    onStateChange: (SceneState) -> Unit
) {
    Column(
        modifier = Modifier
            .width(296.dp)
            .fillMaxHeight()
            .clip(RoundedCornerShape(16.dp))
            .background(StudioColors.PanelBg)
            .border(1.dp, StudioColors.BorderSubtle, RoundedCornerShape(16.dp))
            .padding(14.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(10.dp))
                .background(StudioColors.SurfaceCard)
                .padding(3.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            for (tab in InspectorTab.entries) {
                val selected = tab == activeTab
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (selected) StudioColors.Accent else Color.Transparent)
                        .clickable { onTabSelected(tab) }
                        .padding(vertical = 7.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = tab.label,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = if (selected) Color(0xFF15120F) else StudioColors.TextMuted
                    )
                }
            }
        }

        Spacer(Modifier.height(12.dp))

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            when (activeTab) {
                InspectorTab.MODELS -> ModelControls(state, onStateChange)
                InspectorTab.POSE -> PoseControls(state, onStateChange)
                InspectorTab.CAMERA -> CameraLightControls(state, onStateChange)
            }
        }
    }
}

@Composable
private fun ModelControls(state: SceneState, onStateChange: (SceneState) -> Unit) {
    SectionLabel("Sculpted Library")
    val filtered = FormaLibrary.models.filter { it.category == state.viewMode }
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        filtered.chunked(2).forEach { pair ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                for (item in pair) {
                    Box(modifier = Modifier.weight(1f)) {
                        SmallActionPill(
                            label = item.label,
                            active = state.customModelUri == null && state.activeModelId == item.id,
                            onClick = {
                                onStateChange(
                                    state.copy(
                                        activeModelId = item.id,
                                        customModelUri = null,
                                        customModelName = null,
                                        distance = if (item.headZoom) 1.0f else if (item.category == ViewMode.HEAD) 3.0f else 3.6f,
                                        panY = if (item.headZoom) 0.35f else 0f
                                    )
                                )
                            }
                        )
                    }
                }
            }
        }
    }

    state.customModelName?.let { name ->
        Text(
            text = "Loaded custom: $name",
            fontSize = 11.sp,
            color = StudioColors.Accent
        )
    }

    if (state.viewMode == ViewMode.HEAD) {
        val hs = state.headSculpt
        SectionLabel("Head Sculpt & Features")
        StudioSlider("Cranium Size", "${(hs.craniumSize * 100).roundToInt()}%", "", hs.craniumSize, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(craniumSize = it)))
        }
        StudioSlider("Face Length", "${(hs.faceLength * 100).roundToInt()}%", "", hs.faceLength, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(faceLength = it)))
        }
        StudioSlider("Jaw Width", "${(hs.jawWidth * 100).roundToInt()}%", "", hs.jawWidth, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(jawWidth = it)))
        }
        StudioSlider("Chin Length", "${(hs.chinLength * 100).roundToInt()}%", "", hs.chinLength, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(chinLength = it)))
        }
        StudioSlider("Cheekbones", "${(hs.cheekbones * 100).roundToInt()}%", "", hs.cheekbones, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(cheekbones = it)))
        }
        StudioSlider("Brow Ridge", "${(hs.browRidge * 100).roundToInt()}%", "", hs.browRidge, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(browRidge = it)))
        }
        StudioSlider("Nose Projection", "${(hs.noseProjection * 100).roundToInt()}%", "", hs.noseProjection, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(noseProjection = it)))
        }
        StudioSlider("Nose Width", "${(hs.noseWidth * 100).roundToInt()}%", "", hs.noseWidth, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(noseWidth = it)))
        }
        StudioSlider("Eye Socket Depth", "${(hs.eyeDepth * 100).roundToInt()}%", "", hs.eyeDepth, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(eyeDepth = it)))
        }
        StudioSlider("Lips / Muzzle", "${(hs.lipFullness * 100).roundToInt()}%", "", hs.lipFullness, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(lipFullness = it)))
        }
        StudioSlider("Neck Thickness", "${(hs.neckWidth * 100).roundToInt()}%", "", hs.neckWidth, -1f..1f) {
            onStateChange(state.copy(headSculpt = hs.copy(neckWidth = it)))
        }
    }

    val pr = state.proportions
    SectionLabel("Overall Proportions & Age")
    StudioSlider("Age (Child ↔ Adult)", if (pr.ageRatio < 0.35f) "Child" else if (pr.ageRatio > 0.7f) "Adult" else "Teen", "", pr.ageRatio, 0f..1f) {
        onStateChange(state.copy(proportions = pr.copy(ageRatio = it)))
    }
    StudioSlider("Head Ratio", "${(pr.headScale * 100).roundToInt()}%", "", pr.headScale, 0.7f..1.5f) {
        onStateChange(state.copy(proportions = pr.copy(headScale = it)))
    }
    StudioSlider("Build / Width", "${(pr.widthScale * 100).roundToInt()}%", "", pr.widthScale, 0.75f..1.3f) {
        onStateChange(state.copy(proportions = pr.copy(widthScale = it)))
    }
    StudioSlider("Height / Stretch", "${(pr.heightScale * 100).roundToInt()}%", "", pr.heightScale, 0.8f..1.25f) {
        onStateChange(state.copy(proportions = pr.copy(heightScale = it)))
    }
}

@Composable
private fun PoseControls(state: SceneState, onStateChange: (SceneState) -> Unit) {
    val p = state.pose
    SectionLabel("Pose Presets")
    Row(
        modifier = Modifier.horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        for (preset in FormaLibrary.poses) {
            SmallActionPill(preset.label, active = false) {
                onStateChange(state.copy(pose = preset.pose, yaw = preset.suggestedYaw))
            }
        }
    }

    SectionLabel("Head & Neck")
    StudioSlider("Head Turn", "${p.headYaw.roundToInt()}°", "", p.headYaw, -65f..65f) {
        onStateChange(state.copy(pose = p.copy(headYaw = it)))
    }
    StudioSlider("Head Nod", "${p.headPitch.roundToInt()}°", "", p.headPitch, -40f..45f) {
        onStateChange(state.copy(pose = p.copy(headPitch = it)))
    }
    StudioSlider("Head Tilt", "${p.headRoll.roundToInt()}°", "", p.headRoll, -35f..35f) {
        onStateChange(state.copy(pose = p.copy(headRoll = it)))
    }

    if (state.viewMode == ViewMode.BODY) {
        SectionLabel("Torso")
        StudioSlider("Chest Twist", "${p.chestYaw.roundToInt()}°", "", p.chestYaw, -45f..45f) {
            onStateChange(state.copy(pose = p.copy(chestYaw = it)))
        }
        StudioSlider("Chest Bend", "${p.chestPitch.roundToInt()}°", "", p.chestPitch, -30f..45f) {
            onStateChange(state.copy(pose = p.copy(chestPitch = it)))
        }
        StudioSlider("Chest Lean", "${p.chestRoll.roundToInt()}°", "", p.chestRoll, -28f..28f) {
            onStateChange(state.copy(pose = p.copy(chestRoll = it)))
        }

        SectionLabel("Arms")
        StudioSlider("L Shoulder Swing", "${p.leftShoulderPitch.roundToInt()}°", "", p.leftShoulderPitch, -60f..140f) {
            onStateChange(state.copy(pose = p.copy(leftShoulderPitch = it)))
        }
        StudioSlider("L Arm Raise/Lower", "${p.leftShoulderRoll.roundToInt()}°", "", p.leftShoulderRoll, -45f..80f) {
            onStateChange(state.copy(pose = p.copy(leftShoulderRoll = it)))
        }
        StudioSlider("L Elbow Bend", "${p.leftElbow.roundToInt()}°", "", p.leftElbow, 0f..130f) {
            onStateChange(state.copy(pose = p.copy(leftElbow = it)))
        }
        StudioSlider("R Shoulder Swing", "${p.rightShoulderPitch.roundToInt()}°", "", p.rightShoulderPitch, -60f..140f) {
            onStateChange(state.copy(pose = p.copy(rightShoulderPitch = it)))
        }
        StudioSlider("R Arm Raise/Lower", "${p.rightShoulderRoll.roundToInt()}°", "", p.rightShoulderRoll, -45f..80f) {
            onStateChange(state.copy(pose = p.copy(rightShoulderRoll = it)))
        }
        StudioSlider("R Elbow Bend", "${p.rightElbow.roundToInt()}°", "", p.rightElbow, 0f..130f) {
            onStateChange(state.copy(pose = p.copy(rightElbow = it)))
        }

        SectionLabel("Legs")
        StudioSlider("L Hip Swing", "${p.leftHipPitch.roundToInt()}°", "", p.leftHipPitch, -45f..110f) {
            onStateChange(state.copy(pose = p.copy(leftHipPitch = it)))
        }
        StudioSlider("L Knee Bend", "${p.leftKnee.roundToInt()}°", "", p.leftKnee, 0f..130f) {
            onStateChange(state.copy(pose = p.copy(leftKnee = it)))
        }
        StudioSlider("R Hip Swing", "${p.rightHipPitch.roundToInt()}°", "", p.rightHipPitch, -45f..110f) {
            onStateChange(state.copy(pose = p.copy(rightHipPitch = it)))
        }
        StudioSlider("R Knee Bend", "${p.rightKnee.roundToInt()}°", "", p.rightKnee, 0f..130f) {
            onStateChange(state.copy(pose = p.copy(rightKnee = it)))
        }
    }
}

@Composable
private fun CameraLightControls(state: SceneState, onStateChange: (SceneState) -> Unit) {
    SectionLabel("Camera Angles")
    Row(
        modifier = Modifier.horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        for (preset in FormaLibrary.cameraAngles) {
            SmallActionPill(preset.label, active = false) {
                onStateChange(
                    state.copy(
                        yaw = preset.yaw,
                        pitch = preset.pitch,
                        roll = preset.roll,
                        fov = preset.fov ?: state.fov,
                        perspectiveMode = preset.perspectiveMode ?: state.perspectiveMode
                    )
                )
            }
        }
    }

    StudioSlider("Orbit Yaw", "${state.yaw.roundToInt()}°", "", state.yaw, -180f..180f) {
        onStateChange(state.copy(yaw = it))
    }
    StudioSlider("Camera Pitch", "${state.pitch.roundToInt()}°", "Low/High", state.pitch, -75f..75f) {
        onStateChange(
            state.copy(
                pitch = it,
                perspectiveMode = if (state.perspectiveMode == PerspectiveMode.TWO_POINT) PerspectiveMode.THREE_POINT else state.perspectiveMode
            )
        )
    }
    StudioSlider("Dutch Roll", "${state.roll.roundToInt()}°", "", state.roll, -45f..45f) {
        onStateChange(state.copy(roll = it))
    }
    StudioSlider("Lens FOV", "${state.fov.roundToInt()}°", "Tele ↔ Wide", state.fov, 16f..85f) {
        onStateChange(state.copy(fov = it))
    }

    SectionLabel("Studio Lighting")
    StudioSlider("Key Azimuth", "${state.lightAzimuth.roundToInt()}°", "", state.lightAzimuth, -180f..180f) {
        onStateChange(state.copy(lightAzimuth = it))
    }
    StudioSlider("Key Height", "${state.lightElevation.roundToInt()}°", "", state.lightElevation, -60f..85f) {
        onStateChange(state.copy(lightElevation = it))
    }

    SectionLabel("Guides")
    ToggleRow("Perspective VP Lines", state.showPerspectiveLines) { onStateChange(state.copy(showPerspectiveLines = it)) }
    ToggleRow("Rim Highlight", state.rimLight) { onStateChange(state.copy(rimLight = it)) }
}

@Composable
private fun SectionLabel(text: String) {
    Text(
        text = text.uppercase(),
        fontSize = 10.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.2.sp,
        color = StudioColors.TextMuted,
        modifier = Modifier.padding(top = 4.dp)
    )
}

@Composable
private fun StudioSlider(
    title: String,
    leftLabel: String,
    rightLabel: String,
    value: Float,
    range: ClosedFloatingPointRange<Float>,
    onValueChange: (Float) -> Unit
) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(title, fontSize = 12.sp, fontWeight = FontWeight.Medium, color = StudioColors.TextPrimary)
            val meta = if (rightLabel.isNotEmpty()) "$leftLabel / $rightLabel" else leftLabel
            Text(meta, fontSize = 11.sp, color = StudioColors.TextMuted)
        }
        Slider(
            value = value.coerceIn(range.start, range.endInclusive),
            onValueChange = onValueChange,
            valueRange = range,
            colors = SliderDefaults.colors(
                thumbColor = StudioColors.Accent,
                activeTrackColor = StudioColors.Accent,
                inactiveTrackColor = StudioColors.SurfaceCard
            ),
            modifier = Modifier.height(28.dp)
        )
    }
}

@Composable
private fun ToggleRow(label: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, fontSize = 12.sp, color = StudioColors.TextPrimary)
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Color(0xFF15120F),
                checkedTrackColor = StudioColors.Accent
            )
        )
    }
}

@Composable
private fun SegmentChip(label: String, selected: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(9.dp))
            .background(if (selected) StudioColors.Accent else Color.Transparent)
            .clickable(onClick = onClick)
            .padding(horizontal = 11.dp, vertical = 6.dp)
    ) {
        Text(
            text = label,
            fontSize = 12.sp,
            fontWeight = FontWeight.SemiBold,
            color = if (selected) Color(0xFF15120F) else StudioColors.TextMuted
        )
    }
}

@Composable
private fun SmallActionPill(label: String, active: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(9.dp))
            .background(if (active) StudioColors.AccentSoft else StudioColors.SurfaceCard)
            .border(
                width = 1.dp,
                color = if (active) StudioColors.Accent else StudioColors.BorderSubtle,
                shape = RoundedCornerShape(9.dp)
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 6.dp)
    ) {
        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = FontWeight.Medium,
            color = if (active) StudioColors.Accent else StudioColors.TextPrimary
        )
    }
}
