package com.formaref.app.render

import android.annotation.SuppressLint
import android.content.Context
import android.net.Uri
import android.opengl.Matrix
import android.view.Choreographer
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.SurfaceView
import com.formaref.app.model.FormaLibrary
import com.formaref.app.model.PerspectiveMode
import com.formaref.app.model.SceneState
import com.formaref.app.model.ShadingMode
import com.formaref.app.model.ViewMode
import com.google.android.filament.Camera
import com.google.android.filament.EntityManager
import com.google.android.filament.LightManager
import com.google.android.filament.Renderer
import com.google.android.filament.Skybox
import com.google.android.filament.utils.ModelViewer
import com.google.android.filament.utils.Utils
import java.nio.ByteBuffer
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

/**
 * Native Google Filament PBR + glTF 2.0 / GLB / VRM viewport.
 * Renders bundled sculpted heads/bodies or user-imported .glb/.vrm models on-demand
 * (0 idle frames when parked in PiP) with skeletal bone posing and 1/2/3-Pt/Ortho cameras.
 */
@SuppressLint("ViewConstructor")
class FilamentViewportView(
    context: Context,
    private val onOrbit: (dx: Float, dy: Float) -> Unit,
    private val onZoom: (scaleFactor: Float) -> Unit,
    private val onPan: (dx: Float, dy: Float) -> Unit,
    private val onDoubleTapReset: () -> Unit
) : SurfaceView(context) {

    companion object {
        init {
            Utils.init()
        }
    }

    private val modelViewer: ModelViewer
    private val keyLightEntity: Int
    private val fillLightEntity: Int
    private val rimLightEntity: Int

    private var loadedKey: String? = null
    private var currentState: SceneState = SceneState()
    private var dirty = true

    private val boneRestTransforms = HashMap<Int, FloatArray>()
    private var rootRestTransform: FloatArray? = null
    private var mappedBones: Map<String, Int> = emptyMap()

    private var lastX = 0f
    private var lastY = 0f
    private var prevMidX = 0f
    private var prevMidY = 0f
    private var isPinching = false

    private val scaleDetector = ScaleGestureDetector(
        context,
        object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScaleBegin(detector: ScaleGestureDetector): Boolean {
                isPinching = true
                return true
            }

            override fun onScale(detector: ScaleGestureDetector): Boolean {
                onZoom(detector.scaleFactor)
                return true
            }

            override fun onScaleEnd(detector: ScaleGestureDetector) {
                isPinching = false
            }
        }
    )

    private val gestureDetector = GestureDetector(
        context,
        object : GestureDetector.SimpleOnGestureListener() {
            override fun onDoubleTap(e: MotionEvent): Boolean {
                onDoubleTapReset()
                return true
            }
        }
    )

    private val frameCallback = object : Choreographer.FrameCallback {
        override fun doFrame(frameTimeNanos: Long) {
            if (dirty) {
                dirty = false
                applyCameraAndLights(currentState)
                modelViewer.render(frameTimeNanos)
            }
        }
    }

    init {
        modelViewer = ModelViewer(this)
        val engine = modelViewer.engine
        val scene = modelViewer.scene

        // Matte studio dark backdrop matching Compose UI
        scene.skybox = Skybox.Builder()
            .color(0.067f, 0.071f, 0.078f, 1.0f)
            .build(engine)

        modelViewer.renderer.clearOptions = Renderer.ClearOptions().apply {
            clear = true
        }

        // 3-point studio lighting (warm key + cool bounce fill + rim)
        keyLightEntity = EntityManager.get().create()
        LightManager.Builder(LightManager.Type.DIRECTIONAL)
            .color(1.0f, 0.94f, 0.87f)
            .intensity(95_000f)
            .castShadows(true)
            .build(engine, keyLightEntity)
        scene.addEntity(keyLightEntity)

        fillLightEntity = EntityManager.get().create()
        LightManager.Builder(LightManager.Type.DIRECTIONAL)
            .color(0.55f, 0.68f, 0.88f)
            .intensity(28_000f)
            .build(engine, fillLightEntity)
        scene.addEntity(fillLightEntity)

        rimLightEntity = EntityManager.get().create()
        LightManager.Builder(LightManager.Type.DIRECTIONAL)
            .color(0.95f, 0.75f, 0.55f)
            .intensity(42_000f)
            .build(engine, rimLightEntity)
        scene.addEntity(rimLightEntity)
    }

    fun applyState(state: SceneState) {
        currentState = state
        val targetKey = state.customModelUri?.toString() ?: state.activeModelId
        if (targetKey != loadedKey) {
            loadedKey = targetKey
            if (state.customModelUri != null) {
                loadModelFromUri(state.customModelUri)
            } else {
                val item = FormaLibrary.byId(state.activeModelId)
                loadModelFromAsset(item.assetPath)
            }
        }
        applyPoseAndProportions(state)
        requestDraw()
    }

    private fun requestDraw() {
        dirty = true
        Choreographer.getInstance().postFrameCallback(frameCallback)
    }

    private fun loadModelFromAsset(assetPath: String) {
        val bytes = context.assets.open(assetPath).use { it.readBytes() }
        val buffer = ByteBuffer.allocateDirect(bytes.size).apply {
            put(bytes)
            rewind()
        }
        mountBuffer(buffer, assetPath.endsWith(".vrm", ignoreCase = true))
    }

    private fun loadModelFromUri(uri: Uri) {
        val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: return
        val buffer = ByteBuffer.allocateDirect(bytes.size).apply {
            put(bytes)
            rewind()
        }
        mountBuffer(buffer, uri.toString().endsWith(".vrm", ignoreCase = true))
    }

    private fun mountBuffer(buffer: ByteBuffer, isVrm: Boolean) {
        modelViewer.loadModelGlb(buffer)
        modelViewer.transformToUnitCube()

        val asset = modelViewer.asset ?: return
        val tm = modelViewer.engine.transformManager

        val rootInst = tm.getInstance(asset.root)
        val rootMat = FloatArray(16)
        tm.getTransform(rootInst, rootMat)
        if (isVrm) {
            Matrix.rotateM(rootMat, 0, 180f, 0f, 1f, 0f)
            tm.setTransform(rootInst, rootMat)
        }
        rootRestTransform = rootMat.clone()

        // Map humanoid bones for Mixamo / VRM / glTF rigs
        boneRestTransforms.clear()
        val entities = asset.entities
        fun findBone(vararg regexes: Regex): Int? {
            for (r in regexes) {
                for (e in entities) {
                    val name = asset.getName(e) ?: continue
                    if (r.containsMatchIn(name)) return e
                }
            }
            return null
        }

        val map = LinkedHashMap<String, Int>()
        findBone(Regex("^head$", RegexOption.IGNORE_CASE), Regex("mixamorig:?head$", RegexOption.IGNORE_CASE), Regex("j_bip_c_head", RegexOption.IGNORE_CASE))?.let { map["head"] = it }
        findBone(Regex("spine2", RegexOption.IGNORE_CASE), Regex("upperchest", RegexOption.IGNORE_CASE), Regex("j_bip_c_chest", RegexOption.IGNORE_CASE), Regex("spine1", RegexOption.IGNORE_CASE))?.let { map["chest"] = it }
        findBone(Regex("leftarm$", RegexOption.IGNORE_CASE), Regex("j_bip_l_upperarm", RegexOption.IGNORE_CASE))?.let { map["lUpperArm"] = it }
        findBone(Regex("leftforearm$", RegexOption.IGNORE_CASE), Regex("j_bip_l_lowerarm", RegexOption.IGNORE_CASE))?.let { map["lForeArm"] = it }
        findBone(Regex("rightarm$", RegexOption.IGNORE_CASE), Regex("j_bip_r_upperarm", RegexOption.IGNORE_CASE))?.let { map["rUpperArm"] = it }
        findBone(Regex("rightforearm$", RegexOption.IGNORE_CASE), Regex("j_bip_r_lowerarm", RegexOption.IGNORE_CASE))?.let { map["rForeArm"] = it }
        findBone(Regex("leftupleg$", RegexOption.IGNORE_CASE), Regex("j_bip_l_upperleg", RegexOption.IGNORE_CASE))?.let { map["lUpLeg"] = it }
        findBone(Regex("leftleg$", RegexOption.IGNORE_CASE), Regex("j_bip_l_lowerleg", RegexOption.IGNORE_CASE))?.let { map["lLeg"] = it }
        findBone(Regex("rightupleg$", RegexOption.IGNORE_CASE), Regex("j_bip_r_upperleg", RegexOption.IGNORE_CASE))?.let { map["rUpLeg"] = it }
        findBone(Regex("rightleg$", RegexOption.IGNORE_CASE), Regex("j_bip_r_lowerleg", RegexOption.IGNORE_CASE))?.let { map["rLeg"] = it }

        for (e in map.values) {
            val inst = tm.getInstance(e)
            if (inst != 0) {
                val m = FloatArray(16)
                tm.getTransform(inst, m)
                boneRestTransforms[e] = m
            }
        }
        mappedBones = map
    }

    private fun applyPoseAndProportions(state: SceneState) {
        val asset = modelViewer.asset ?: return
        val tm = modelViewer.engine.transformManager
        val p = state.pose
        val pr = state.proportions
        val childAmt = 1f - pr.ageRatio

        // Overall root proportion scaling (width, height, Child <-> Adult height)
        rootRestTransform?.let { base ->
            val out = base.clone()
            val ageH = 1f - childAmt * 0.24f
            Matrix.scaleM(out, 0, pr.widthScale * (1f - childAmt * 0.08f), pr.heightScale * ageH, pr.widthScale * (1f - childAmt * 0.05f))
            if (mappedBones.isEmpty()) {
                // Non-rigged sculpted head: apply head turn/nod/tilt cleanly on root
                Matrix.rotateM(out, 0, p.headYaw, 0f, 1f, 0f)
                Matrix.rotateM(out, 0, p.headPitch, 1f, 0f, 0f)
                Matrix.rotateM(out, 0, p.headRoll, 0f, 0f, 1f)
            }
            tm.setTransform(tm.getInstance(asset.root), out)
        }

        fun setBone(key: String, rx: Float, ry: Float, rz: Float, extraScale: Float = 1f) {
            val entity = mappedBones[key] ?: return
            val rest = boneRestTransforms[entity] ?: return
            val m = rest.clone()
            Matrix.rotateM(m, 0, ry, 0f, 1f, 0f)
            Matrix.rotateM(m, 0, rx, 1f, 0f, 0f)
            Matrix.rotateM(m, 0, rz, 0f, 0f, 1f)
            if (extraScale != 1f) {
                Matrix.scaleM(m, 0, extraScale, extraScale, extraScale)
            }
            tm.setTransform(tm.getInstance(entity), m)
        }

        if (mappedBones.isNotEmpty()) {
            val headRatio = pr.headScale * (1f + childAmt * 0.42f)
            setBone("head", p.headPitch, p.headYaw, p.headRoll, headRatio)
            setBone("chest", p.chestPitch, p.chestYaw, p.chestRoll)
            setBone("lUpperArm", -p.leftShoulderPitch, 0f, -p.leftShoulderRoll)
            setBone("lForeArm", 0f, -p.leftElbow, 0f)
            setBone("rUpperArm", -p.rightShoulderPitch, 0f, p.rightShoulderRoll)
            setBone("rForeArm", 0f, p.rightElbow, 0f)
            setBone("lUpLeg", -p.leftHipPitch, 0f, 0f)
            setBone("lLeg", p.leftKnee, 0f, 0f)
            setBone("rUpLeg", -p.rightHipPitch, 0f, 0f)
            setBone("rLeg", p.rightKnee, 0f, 0f)
            asset.animator.updateBoneMatrices()
        }
    }

    private fun applyCameraAndLights(s: SceneState) {
        val aspect = width.toDouble().coerceAtLeast(1.0) / height.toDouble().coerceAtLeast(1.0)
        val cam = modelViewer.camera

        if (s.perspectiveMode == PerspectiveMode.ORTHO) {
            val hh = s.distance * 0.28
            cam.setProjection(Camera.Projection.ORTHO, -hh * aspect, hh * aspect, -hh, hh, 0.05, 50.0)
        } else {
            cam.setProjection(s.fov.toDouble(), aspect, 0.05, 50.0, Camera.Fov.VERTICAL)
        }

        val effYaw = if (s.perspectiveMode == PerspectiveMode.ONE_POINT) 0f else s.yaw
        val effPitch = when (s.perspectiveMode) {
            PerspectiveMode.ONE_POINT, PerspectiveMode.TWO_POINT -> 0f
            else -> s.pitch
        }
        val effRoll = when (s.perspectiveMode) {
            PerspectiveMode.ONE_POINT, PerspectiveMode.TWO_POINT -> 0f
            else -> s.roll
        }

        val yr = Math.toRadians(effYaw.toDouble())
        val pr = Math.toRadians(effPitch.toDouble())
        val rr = Math.toRadians(effRoll.toDouble())

        val dist = s.distance.toDouble()
        val camX = s.panX + dist * cos(pr) * sin(yr)
        val camY = s.panY - dist * sin(pr)
        val camZ = dist * cos(pr) * cos(yr)

        cam.lookAt(camX, camY, camZ, s.panX.toDouble(), s.panY.toDouble(), 0.0, sin(rr), cos(rr), 0.0)

        // Studio lights (direction points from light toward origin)
        val laz = Math.toRadians(s.lightAzimuth.toDouble()).toFloat()
        val lel = Math.toRadians(s.lightElevation.toDouble()).toFloat()
        val lx = cos(lel) * sin(laz)
        val ly = sin(lel)
        val lz = cos(lel) * cos(laz)

        val lm = modelViewer.engine.lightManager
        val keyIntensity = when (s.shadingMode) {
            ShadingMode.TOON -> 125_000f
            ShadingMode.PLANAR -> 105_000f
            else -> 95_000f
        }
        lm.setIntensity(lm.getInstance(keyLightEntity), keyIntensity)
        lm.setDirection(lm.getInstance(keyLightEntity), -lx, -ly, -lz)
        lm.setDirection(lm.getInstance(fillLightEntity), lx, -0.3f, lz)
        lm.setDirection(lm.getInstance(rimLightEntity), lx, -max(0.2f, ly), lz)
        lm.setIntensity(lm.getInstance(rimLightEntity), if (s.rimLight) 42_000f else 0f)
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(event: MotionEvent): Boolean {
        scaleDetector.onTouchEvent(event)
        gestureDetector.onTouchEvent(event)

        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                lastX = event.x
                lastY = event.y
            }
            MotionEvent.ACTION_POINTER_DOWN -> {
                if (event.pointerCount == 2) {
                    prevMidX = (event.getX(0) + event.getX(1)) * 0.5f
                    prevMidY = (event.getY(0) + event.getY(1)) * 0.5f
                }
            }
            MotionEvent.ACTION_MOVE -> {
                if (event.pointerCount == 1 && !isPinching) {
                    onOrbit(event.x - lastX, event.y - lastY)
                    lastX = event.x
                    lastY = event.y
                } else if (event.pointerCount == 2) {
                    val midX = (event.getX(0) + event.getX(1)) * 0.5f
                    val midY = (event.getY(0) + event.getY(1)) * 0.5f
                    onPan(midX - prevMidX, midY - prevMidY)
                    prevMidX = midX
                    prevMidY = midY
                }
            }
        }
        return true
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        requestDraw()
    }
}
