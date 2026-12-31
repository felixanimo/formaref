package com.formaref.app.model

import android.net.Uri

enum class ViewMode { HEAD, BODY }

enum class PerspectiveMode(val label: String, val defaultFov: Float) {
    ONE_POINT("1-Pt", 40f),
    TWO_POINT("2-Pt", 44f),
    THREE_POINT("3-Pt", 60f),
    ORTHO("Ortho", 14f)
}

enum class ShadingMode(val label: String) {
    CLAY("Clay"),
    PLANAR("Planar"),
    TOON("Toon"),
    ORIGINAL("Original");

    fun next(): ShadingMode = entries[(ordinal + 1) % entries.size]
}

data class SculptedModelItem(
    val id: String,
    val category: ViewMode,
    val label: String,
    val assetPath: String,
    val source: String,
    val headZoom: Boolean = false
)

data class ProportionParams(
    val ageRatio: Float = 1.0f,     // 0 = Child (~5 heads), 1 = Adult (~7.5 heads)
    val headScale: Float = 1.0f,    // 0.7..1.5
    val widthScale: Float = 1.0f,   // 0.75..1.3
    val heightScale: Float = 1.0f   // 0.8..1.25
)

data class HeadSculptParams(
    val craniumSize: Float = 0f,
    val faceLength: Float = 0f,
    val jawWidth: Float = 0f,
    val chinLength: Float = 0f,
    val cheekbones: Float = 0f,
    val browRidge: Float = 0f,
    val noseProjection: Float = 0f,
    val noseWidth: Float = 0f,
    val eyeDepth: Float = 0f,
    val lipFullness: Float = 0f,
    val neckWidth: Float = 0f
)

data class PoseParams(
    val headYaw: Float = 0f,
    val headPitch: Float = 0f,
    val headRoll: Float = 0f,
    val chestYaw: Float = 0f,
    val chestPitch: Float = 0f,
    val chestRoll: Float = 0f,
    val leftShoulderPitch: Float = 0f,
    val leftShoulderRoll: Float = 0f,
    val leftElbow: Float = 0f,
    val rightShoulderPitch: Float = 0f,
    val rightShoulderRoll: Float = 0f,
    val rightElbow: Float = 0f,
    val leftHipPitch: Float = 0f,
    val leftKnee: Float = 0f,
    val rightHipPitch: Float = 0f,
    val rightKnee: Float = 0f
)

data class SceneState(
    val viewMode: ViewMode = ViewMode.HEAD,
    val activeModelId: String = "bust_male",
    val customModelUri: Uri? = null,
    val customModelName: String? = null,
    val proportions: ProportionParams = ProportionParams(),
    val headSculpt: HeadSculptParams = HeadSculptParams(),
    val pose: PoseParams = PoseParams(),
    val shadingMode: ShadingMode = ShadingMode.CLAY,
    val perspectiveMode: PerspectiveMode = PerspectiveMode.THREE_POINT,
    val showGuides: Boolean = true,
    val showPerspectiveLines: Boolean = true,
    val rimLight: Boolean = true,
    val yaw: Float = 24f,
    val pitch: Float = -4f,
    val roll: Float = 0f,
    val distance: Float = 3.0f,
    val panX: Float = 0f,
    val panY: Float = 0f,
    val fov: Float = 40f,
    val lightAzimuth: Float = 48f,
    val lightElevation: Float = 34f,
    val lightDragMode: Boolean = false
)

data class PosePreset(
    val id: String,
    val label: String,
    val pose: PoseParams,
    val suggestedYaw: Float = 24f
)

data class CameraAnglePreset(
    val id: String,
    val label: String,
    val yaw: Float,
    val pitch: Float,
    val roll: Float = 0f,
    val fov: Float? = null,
    val perspectiveMode: PerspectiveMode? = null
)

object FormaLibrary {
    val models = listOf(
        SculptedModelItem("bust_male", ViewMode.HEAD, "Male Bust", "models/bust_male.glb", "Blender CC0 / MIT"),
        SculptedModelItem("bust_female", ViewMode.HEAD, "Female Bust", "models/bust_female.glb", "Blender CC0 / MIT"),
        SculptedModelItem("asaro", ViewMode.HEAD, "Asaro Planar", "models/asaro_planar_head.glb", "CC BY-SA 4.0"),
        SculptedModelItem("real_scan", ViewMode.HEAD, "Realistic Scan", "models/realistic_head.glb", "Lee Perry-Smith (CC-BY)"),
        SculptedModelItem("mannequin", ViewMode.BODY, "Male Mannequin", "models/mannequin_body.glb", "Xbot (52-bone rig)"),
        SculptedModelItem("female_mannequin", ViewMode.BODY, "Female Mannequin", "models/female_mannequin.glb", "Ybot (52-bone rig)"),
        SculptedModelItem("anime_body", ViewMode.BODY, "Anime Figure", "models/anime_character.vrm", "VRM 1.0 Humanoid Rig")
    )

    fun byId(id: String): SculptedModelItem = models.firstOrNull { it.id == id } ?: models.first()

    val poses = listOf(
        PosePreset("rest", "Rest", PoseParams(), 22f),
        PosePreset(
            "apose", "A-Pose",
            PoseParams(leftShoulderRoll = 48f, leftElbow = 8f, rightShoulderRoll = 48f, rightElbow = 8f, leftKnee = 4f, rightKnee = 4f),
            22f
        ),
        PosePreset(
            "contrapposto", "Contrapposto",
            PoseParams(
                headYaw = -14f, headPitch = 4f, headRoll = -6f,
                chestYaw = 12f, chestPitch = 2f, chestRoll = 7f,
                leftShoulderPitch = 6f, leftShoulderRoll = 55f, leftElbow = 24f,
                rightShoulderPitch = 18f, rightShoulderRoll = 62f, rightElbow = 52f,
                leftHipPitch = -6f, leftKnee = 6f,
                rightHipPitch = 16f, rightKnee = 26f
            ),
            28f
        ),
        PosePreset(
            "heroic", "Heroic 3/4",
            PoseParams(
                headYaw = -22f, headPitch = -5f,
                chestYaw = 18f, chestPitch = -5f,
                leftShoulderPitch = -12f, leftShoulderRoll = 42f, leftElbow = 30f,
                rightShoulderPitch = 26f, rightShoulderRoll = 46f, rightElbow = 48f,
                leftHipPitch = -10f, leftKnee = 10f,
                rightHipPitch = 16f, rightKnee = 18f
            ),
            34f
        ),
        PosePreset(
            "action", "Action",
            PoseParams(
                headYaw = -26f, headPitch = 8f,
                chestYaw = 28f, chestPitch = 14f, chestRoll = -6f,
                leftShoulderPitch = 55f, leftShoulderRoll = 28f, leftElbow = 72f,
                rightShoulderPitch = -26f, rightShoulderRoll = 34f, rightElbow = 48f,
                leftHipPitch = 38f, leftKnee = 48f,
                rightHipPitch = -24f, rightKnee = 22f
            ),
            40f
        ),
        PosePreset(
            "seated", "Seated",
            PoseParams(
                headYaw = 10f, headPitch = 6f, chestPitch = 8f,
                leftShoulderPitch = 24f, leftShoulderRoll = 52f, leftElbow = 54f,
                rightShoulderPitch = 20f, rightShoulderRoll = 52f, rightElbow = 48f,
                leftHipPitch = 84f, leftKnee = 84f,
                rightHipPitch = 78f, rightKnee = 80f
            ),
            36f
        )
    )

    val cameraAngles = listOf(
        CameraAnglePreset("front", "Front", yaw = 0f, pitch = 0f),
        CameraAnglePreset("three_quarter", "3/4 View", yaw = 28f, pitch = -4f),
        CameraAnglePreset("profile", "Profile", yaw = 90f, pitch = 0f),
        CameraAnglePreset("low_angle", "Low (3-Pt)", yaw = 26f, pitch = 32f, fov = 62f, perspectiveMode = PerspectiveMode.THREE_POINT),
        CameraAnglePreset("high_angle", "High (3-Pt)", yaw = 28f, pitch = -34f, fov = 60f, perspectiveMode = PerspectiveMode.THREE_POINT),
        CameraAnglePreset("dutch", "Dutch Action", yaw = 34f, pitch = 20f, roll = -12f, fov = 64f, perspectiveMode = PerspectiveMode.THREE_POINT)
    )
}
