package com.emstudios.tornadoalley;

import android.Manifest;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.view.Surface;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.ar.core.Anchor;
import com.google.ar.core.ArCoreApk;
import com.google.ar.core.Camera;
import com.google.ar.core.Config;
import com.google.ar.core.Frame;
import com.google.ar.core.HitResult;
import com.google.ar.core.Plane;
import com.google.ar.core.Session;
import com.google.ar.core.Trackable;
import com.google.ar.core.TrackingState;

import java.util.List;
import java.util.Locale;

import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

/**
 * Native ARCore Plane-Finding & 6DoF Anchoring bridge for Capacitor Android.
 * Renders the ARCore camera feed behind a transparent WebView and streams
 * 6DoF view/projection/reticle/anchor matrices to Three.js at 60fps.
 */
@CapacitorPlugin(name = "ArCore")
public class ArCorePlugin extends Plugin implements GLSurfaceView.Renderer {
    private static final int CAMERA_REQ_CODE = 9412;

    private Session session = null;
    private GLSurfaceView glView = null;
    private ArCoreBackgroundRenderer bgRenderer = null;
    private volatile Anchor currentAnchor = null;
    private volatile HitResult pendingHit = null;
    private volatile Plane pendingPlane = null;
    private volatile boolean placeRequested = false;
    private volatile boolean clearRequested = false;
    private volatile boolean isRunning = false;
    private volatile int viewportWidth = 1;
    private volatile int viewportHeight = 1;
    private volatile boolean viewportChanged = false;
    private volatile String currentMode = "tabletop";

    @PluginMethod
    public void isSupported(PluginCall call) {
        ArCoreApk.Availability avail = ArCoreApk.getInstance().checkAvailability(getContext());
        boolean supported = avail.isSupported();
        JSObject ret = new JSObject();
        ret.put("supported", supported);
        ret.put("availability", avail.name());
        call.resolve(ret);
    }

    @PluginMethod
    public void startSession(PluginCall call) {
        currentMode = call.getString("mode", "tabletop");

        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CAMERA)
                != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                getActivity(),
                new String[] { Manifest.permission.CAMERA },
                CAMERA_REQ_CODE
            );
            call.reject("Camera permission requested. Please tap AR again after granting permission.");
            return;
        }

        getActivity().runOnUiThread(() -> {
            try {
                ArCoreApk.InstallStatus installStatus =
                    ArCoreApk.getInstance().requestInstall(getActivity(), true);
                if (installStatus == ArCoreApk.InstallStatus.INSTALL_REQUESTED) {
                    call.reject("Google Play Services for AR installation requested.");
                    return;
                }

                if (session == null) {
                    session = new Session(getContext());
                    Config config = new Config(session);
                    config.setPlaneFindingMode(Config.PlaneFindingMode.HORIZONTAL);
                    config.setFocusMode(Config.FocusMode.AUTO);
                    config.setUpdateMode(Config.UpdateMode.LATEST_CAMERA_IMAGE);
                    session.configure(config);
                }

                attachGlViewBehindWebView();
                session.resume();
                isRunning = true;
                if (glView != null) {
                    glView.onResume();
                }

                JSObject ret = new JSObject();
                ret.put("started", true);
                call.resolve(ret);
            } catch (Exception e) {
                stopInternal();
                call.reject("ARCore failed to start: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void placeAnchor(PluginCall call) {
        if (session == null || pendingHit == null || pendingPlane == null) {
            JSObject ret = new JSObject();
            ret.put("placed", false);
            call.resolve(ret);
            return;
        }
        placeRequested = true;
        JSObject ret = new JSObject();
        ret.put("placed", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearAnchor(PluginCall call) {
        clearRequested = true;
        call.resolve();
    }

    @PluginMethod
    public void stopSession(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            stopInternal();
            call.resolve();
        });
    }

    private void attachGlViewBehindWebView() {
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        if (getActivity() != null) {
            getActivity().getWindow().getDecorView().setBackgroundColor(Color.TRANSPARENT);
            View content = getActivity().findViewById(android.R.id.content);
            if (content != null) {
                content.setBackgroundColor(Color.TRANSPARENT);
            }
        }
        webView.setBackgroundColor(Color.TRANSPARENT);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        if (glView == null) {
            glView = new GLSurfaceView(getContext());
            glView.setPreserveEGLContextOnPause(true);
            glView.setEGLContextClientVersion(2);
            glView.setEGLConfigChooser(8, 8, 8, 8, 16, 0);
            glView.setRenderer(this);
            glView.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);
        }

        ViewGroup parent = (ViewGroup) webView.getParent();
        if (parent != null && glView.getParent() == null) {
            parent.addView(
                glView,
                0,
                new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
            );
            webView.bringToFront();
        }
        glView.setVisibility(View.VISIBLE);
    }

    private void stopInternal() {
        isRunning = false;
        pendingHit = null;
        if (currentAnchor != null) {
            currentAnchor.detach();
            currentAnchor = null;
        }
        if (glView != null) {
            glView.onPause();
            glView.setVisibility(View.GONE);
        }
        if (session != null) {
            try {
                session.pause();
            } catch (Exception ignored) {}
        }
        if (getActivity() != null) {
            int bg = Color.parseColor("#070a10");
            getActivity().getWindow().getDecorView().setBackgroundColor(bg);
            View content = getActivity().findViewById(android.R.id.content);
            if (content != null) {
                content.setBackgroundColor(bg);
            }
        }
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null) {
            webView.setBackgroundColor(Color.parseColor("#070a10"));
            webView.evaluateJavascript("window.__arCoreFrame = null;", null);
        }
    }

    @Override
    public void onSurfaceCreated(GL10 gl, EGLConfig config) {
        GLES20.glClearColor(0.0f, 0.0f, 0.0f, 1.0f);
        bgRenderer = new ArCoreBackgroundRenderer();
        bgRenderer.createOnGlThread();
    }

    @Override
    public void onSurfaceChanged(GL10 gl, int width, int height) {
        GLES20.glViewport(0, 0, width, height);
        viewportWidth = Math.max(1, width);
        viewportHeight = Math.max(1, height);
        viewportChanged = true;
    }

    @Override
    public void onDrawFrame(GL10 gl) {
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT | GLES20.GL_DEPTH_BUFFER_BIT);
        if (!isRunning || session == null || bgRenderer == null) return;

        try {
            if (viewportChanged) {
                int rotation = Surface.ROTATION_0;
                if (getActivity() != null && getActivity().getDisplay() != null) {
                    rotation = getActivity().getDisplay().getRotation();
                }
                session.setDisplayGeometry(rotation, viewportWidth, viewportHeight);
                viewportChanged = false;
            }

            session.setCameraTextureName(bgRenderer.getTextureId());
            Frame frame = session.update();
            bgRenderer.draw(frame);

            Camera camera = frame.getCamera();
            boolean tracking = camera.getTrackingState() == TrackingState.TRACKING;

            float[] viewMatrix = new float[16];
            float[] projMatrix = new float[16];
            camera.getViewMatrix(viewMatrix, 0);
            camera.getProjectionMatrix(projMatrix, 0, 0.1f, 3600.0f);

            if (clearRequested) {
                clearRequested = false;
                if (currentAnchor != null) {
                    currentAnchor.detach();
                    currentAnchor = null;
                }
            }

            if (placeRequested) {
                placeRequested = false;
                Plane plane = pendingPlane;
                HitResult hit = pendingHit;
                if (plane != null && hit != null && plane.getTrackingState() == TrackingState.TRACKING) {
                    if (currentAnchor != null) {
                        currentAnchor.detach();
                    }
                    // Attach anchor directly to the detected horizontal Plane trackable
                    currentAnchor = plane.createAnchor(hit.getHitPose());
                }
            }

            boolean hasPlane = false;
            float[] reticleMatrix = new float[16];
            pendingHit = null;
            pendingPlane = null;

            if (tracking && currentAnchor == null) {
                float hitY = "life-size".equals(currentMode)
                    ? viewportHeight * 0.68f
                    : viewportHeight * 0.5f;
                List<HitResult> hits = frame.hitTest(viewportWidth * 0.5f, hitY);
                for (HitResult hit : hits) {
                    Trackable trackable = hit.getTrackable();
                    if (trackable instanceof Plane) {
                        Plane plane = (Plane) trackable;
                            if (plane.getType() == Plane.Type.HORIZONTAL_UPWARD_FACING
                                && plane.getTrackingState() == TrackingState.TRACKING
                                && plane.isPoseInPolygon(hit.getHitPose())) {
                            hit.getHitPose().toMatrix(reticleMatrix, 0);
                            pendingHit = hit;
                            pendingPlane = plane;
                            hasPlane = true;
                            break;
                        }
                    }
                }
            }

            boolean anchorPlaced = currentAnchor != null
                && currentAnchor.getTrackingState() == TrackingState.TRACKING;
            float[] anchorMatrix = new float[16];
            if (anchorPlaced) {
                currentAnchor.getPose().toMatrix(anchorMatrix, 0);
            }

            final String js = buildFrameJs(
                tracking,
                hasPlane,
                anchorPlaced,
                viewMatrix,
                projMatrix,
                reticleMatrix,
                anchorMatrix
            );
            WebView webView = getBridge() != null ? getBridge().getWebView() : null;
            if (webView != null) {
                webView.post(() -> webView.evaluateJavascript(js, null));
            }
        } catch (Exception ignored) {
        }
    }

    private static String buildFrameJs(
        boolean tracking,
        boolean hasPlane,
        boolean anchorPlaced,
        float[] view,
        float[] proj,
        float[] reticle,
        float[] anchor
    ) {
        StringBuilder sb = new StringBuilder(640);
        sb.append("window.__arCoreFrame={tracking:")
          .append(tracking)
          .append(",hasPlane:")
          .append(hasPlane)
          .append(",anchorPlaced:")
          .append(anchorPlaced)
          .append(",viewMatrix:");
        appendFloatArray(sb, view);
        sb.append(",projMatrix:");
        appendFloatArray(sb, proj);
        sb.append(",reticleMatrix:");
        appendFloatArray(sb, reticle);
        sb.append(",anchorMatrix:");
        appendFloatArray(sb, anchor);
        sb.append("};");
        return sb.toString();
    }

    private static void appendFloatArray(StringBuilder sb, float[] arr) {
        sb.append('[');
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(String.format(Locale.US, "%.5f", arr[i]));
        }
        sb.append(']');
    }
}
