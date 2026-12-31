package fc.ballszn.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.Context;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.media.AudioAttributes;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** El juego web dentro de una app: sin internet, a pantalla completa y con la partida guardada en el teléfono. */
public class MainActivity extends Activity {
  /** Dirección inventada: nunca sale del teléfono, solo da a la partida un sitio fijo donde guardarse. */
  private static final String HOME = "https://ballszn.invalid/";
  private static final int SAVE = 1, OPEN = 2;
  private WebView web;
  private String pending = "";
  private ValueCallback<Uri[]> picked;
  private long lastBack;
  private WifiManager.MulticastLock hears;
  private TextToSpeech narrator;
  private volatile boolean speaks;
  private final Link link = new Link((kind, text) -> runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.ballsznNet&&ballsznNet(" + JSONObject.quote(kind) + "," + JSONObject.quote(text) + ")", null); }));

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    // El juego va a 60 imágenes por segundo: con la pantalla a 90 o 120 el teléfono trabaja y se calienta sin ganar nada.
    WindowManager.LayoutParams look = getWindow().getAttributes();
    look.preferredRefreshRate = 60f;
    getWindow().setAttributes(look);
    web = new WebView(this);
    web.setBackgroundColor(0xFF0B1512);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(true);
    web.addJavascriptInterface(new Bridge(), "BallSZNApp");
    hireNarrator();
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (HOME.equals(r.getUrl().toString())) {
          try { return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html")); } catch (IOException e) { /* sigue abajo */ }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "No", null, new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOME.equals(r.getUrl().toString()); }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
        if (picked != null) picked.onReceiveValue(null);
        picked = done;
        startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN);
        return true;
      }
    });
    setContentView(web, new ViewGroup.LayoutParams(-1, -1));
    web.loadUrl(HOME);
  }

  /** Lo que el juego puede pedirle al teléfono. */
  private final class Bridge {
    @JavascriptInterface public void save(String name, String text) {
      runOnUiThread(() -> {
        pending = text;
        startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE);
      });
    }
    @JavascriptInterface public void netHost(String name) { listen(true); link.host(name); }
    @JavascriptInterface public void netSearch() { listen(true); link.search(); }
    @JavascriptInterface public void netJoin(String address) { link.join(address); }
    @JavascriptInterface public void netSend(String text) { link.send(text); }
    @JavascriptInterface public void netClose() { link.close(); listen(false); }
    @JavascriptInterface public boolean canSay() { return speaks; }
    @JavascriptInterface public void say(String text, float rate, float pitch) {
      if (!speaks) return;
      narrator.setSpeechRate(rate); narrator.setPitch(pitch);
      narrator.speak(text, TextToSpeech.QUEUE_ADD, null, "f" + System.nanoTime());
    }
    @JavascriptInterface public void hush() { if (narrator != null) narrator.stop(); }
    @JavascriptInterface public void wide(boolean on) {
      runOnUiThread(() -> setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE));
    }
  }

  /** Quien narra es la voz del propio teléfono, en el español que tenga; prefiere las que no necesitan internet y suenan mejor. */
  private void hireNarrator() {
    narrator = new TextToSpeech(this, state -> {
      if (state != TextToSpeech.SUCCESS || narrator == null) return;
      try {
        for (Locale l : new Locale[] { new Locale("es", "ES"), new Locale("es", "US"), new Locale("es", "MX"), new Locale("es") }) if (narrator.setLanguage(l) >= TextToSpeech.LANG_AVAILABLE) { speaks = true; break; }
        Voice best = null;
        if (speaks && narrator.getVoices() != null) for (Voice v : narrator.getVoices()) {
          if (!"es".equals(v.getLocale().getLanguage()) || v.isNetworkConnectionRequired() || v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
          if (best == null || v.getQuality() > best.getQuality()) best = v;
        }
        Voice now = speaks ? narrator.getVoice() : null;
        if (best != null && (now == null || best.getQuality() > now.getQuality())) narrator.setVoice(best);
        narrator.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
      } catch (RuntimeException e) { speaks = false; }
      narrator.setOnUtteranceProgressListener(new UtteranceProgressListener() {
        private void over() { runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.ballsznVoice&&ballsznVoice()", null); }); }
        @Override public void onStart(String id) { }
        @Override public void onDone(String id) { over(); }
        @Override public void onError(String id) { over(); }
      });
    });
  }

  /** Muchos teléfonos ignoran lo que se pregunta a toda la red si no se pide esto. */
  private synchronized void listen(boolean on) {
    try {
      if (hears == null) { hears = ((WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE)).createMulticastLock("ballszn"); hears.setReferenceCounted(false); }
      if (on) hears.acquire(); else if (hears.isHeld()) hears.release();
    } catch (RuntimeException e) { /* sin wifi: queda la dirección a mano */ }
  }
  @Override protected void onDestroy() { link.close(); listen(false); if (narrator != null) { narrator.shutdown(); narrator = null; } super.onDestroy(); }

  @Override protected void onActivityResult(int request, int result, Intent data) {
    Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
    if (request == OPEN && picked != null) { picked.onReceiveValue(uri == null ? null : new Uri[] { uri }); picked = null; }
    if (request == SAVE && uri != null) {
      try (OutputStream out = getContentResolver().openOutputStream(uri)) {
        out.write(pending.getBytes(StandardCharsets.UTF_8));
        Toast.makeText(this, "Partida exportada", Toast.LENGTH_SHORT).show();
      } catch (IOException | RuntimeException e) { Toast.makeText(this, "No se pudo guardar el archivo", Toast.LENGTH_LONG).show(); }
      pending = "";
    }
  }

  /** Atrás pausa el partido; dos veces seguidas, sale. */
  @Override public boolean onKeyDown(int code, KeyEvent e) {
    if (code != KeyEvent.KEYCODE_BACK) return super.onKeyDown(code, e);
    long now = System.currentTimeMillis();
    if (now - lastBack < 2000) { moveTaskToBack(true); return true; }
    lastBack = now;
    web.evaluateJavascript("if(!document.querySelector('.modal'))window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}))", null);
    Toast.makeText(this, "Atrás otra vez para salir", Toast.LENGTH_SHORT).show();
    return true;
  }
  @Override protected void onPause() { super.onPause(); if (narrator != null) narrator.stop(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
}
