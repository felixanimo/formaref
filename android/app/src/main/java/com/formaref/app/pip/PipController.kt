package com.formaref.app.pip

import android.app.Activity
import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.app.RemoteAction
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.os.Build
import android.util.Rational

/**
 * Manages Android Picture-in-Picture overlay mode with quick RemoteActions
 * so artists can rotate the 3D reference, cycle shading, or flip key light
 * directly from the floating PiP window over their drawing app.
 */
object PipController {
    const val ACTION_PIP_CONTROL = "com.formaref.app.PIP_CONTROL"
    const val EXTRA_COMMAND = "command"

    const val CMD_ROTATE_LEFT = "rotate_left"
    const val CMD_ROTATE_RIGHT = "rotate_right"
    const val CMD_CYCLE_SHADE = "cycle_shade"
    const val CMD_FLIP_LIGHT = "flip_light"

    fun buildParams(context: Context, aspectWidth: Int = 3, aspectHeight: Int = 4): PictureInPictureParams {
        val actions = listOf(
            createAction(context, 101, android.R.drawable.ic_media_rew, "Rotate Left", CMD_ROTATE_LEFT),
            createAction(context, 102, android.R.drawable.ic_media_ff, "Rotate Right", CMD_ROTATE_RIGHT),
            createAction(context, 103, android.R.drawable.ic_menu_view, "Shading", CMD_CYCLE_SHADE),
            createAction(context, 104, android.R.drawable.ic_menu_compass, "Flip Light", CMD_FLIP_LIGHT)
        )

        val builder = PictureInPictureParams.Builder()
            .setAspectRatio(Rational(aspectWidth, aspectHeight))
            .setActions(actions)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            builder.setSeamlessResizeEnabled(true)
        }
        return builder.build()
    }

    fun enterPip(activity: Activity, portraitRatio: Boolean = true): Boolean {
        val params = if (portraitRatio) buildParams(activity, 3, 4) else buildParams(activity, 4, 3)
        return activity.enterPictureInPictureMode(params)
    }

    private fun createAction(
        context: Context,
        requestCode: Int,
        iconRes: Int,
        title: String,
        command: String
    ): RemoteAction {
        val intent = Intent(ACTION_PIP_CONTROL)
            .setPackage(context.packageName)
            .putExtra(EXTRA_COMMAND, command)

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return RemoteAction(Icon.createWithResource(context, iconRes), title, title, pendingIntent)
    }
}
