# FormaRef — 3D Drawing Reference Studio for Android Tablets

A clean, lightweight 3D drawing reference application built for digital artists on Android tablets—featuring a **bundled open-licensed library of real sculpted 3D heads and rigged bodies** (`.glb` / `.vrm`), **1-Point / 2-Point / 3-Point / Ortho Perspective Views** with live vanishing-point guides, real-time skeletal posing & Child ↔ Adult proportion scaling, custom `.glb` / `.vrm` / `.obj` import, and **Picture-in-Picture (PiP) + Freeform Overlay**.

## Bundled Sculpted 3D Models (Open-Licensed)

See [CREDITS.md](CREDITS.md) for full license attribution.

- **Heads:** Male Bust, Female Bust, Stylized/Anime Head, Asaro Planar Head, Low-Poly Planar Head, Realistic Head Scan, Anatomical Skull, and Anime VRM Head.
- **Rigged Bodies:** Studio Mannequin (52-bone rig), Female Figure (52-bone rig), and Anime VRM Character (humanoid rig).
- **Custom Import:** Drop or import any `.glb`, `.gltf`, `.vrm` (VRoid Studio), or `.obj` (MakeHuman / Blender / Sketchfab).

## Architecture

- `android/` — Native **Kotlin + Jetpack Compose + Google Filament (`gltfio`)** Android Studio project (`assets/models/` pre-populated with all sculpted `.glb` & `.vrm` assets, on-demand frame rendering for low battery/RAM usage in PiP, native `OpenDocument` model import, and true Android PiP + Freeform Pop-up Window).
- `preview/` — Local **Three.js + GLTFLoader / OBJLoader** live preview & tablet PWA.

## 1. Run the Live Preview (PC or Android Tablet over Wi-Fi)

```powershell
node preview/serve.mjs
```

Open `http://localhost:4173` on your PC or the printed local Wi-Fi URL on your Android tablet.

## 2. Build the Native Android APK

1. Open `android/` in **Android Studio** (Ladybug or newer, JDK 17, Android SDK 35).
2. Let Gradle sync (downloads Filament 1.56 & Jetpack Compose dependencies).
3. Run on your Android tablet via USB Debugging or build an APK via **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
