package br.com.willifes.academy;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class AcademyActivity extends Activity {
    private static final String HOST = "academy.android.invalid";
    private static final Uri ORIGIN = Uri.parse("https://" + HOST);
    private static final String START = ORIGIN + "/index.html";
    private static final String CHANNEL_READY = "academy-export-v1";
    private static final int OPEN_DOCUMENT = 10;
    private static final int SAVE_DOCUMENT = 11;
    private static final int MAX_EXPORT = 8 * 1024 * 1024;

    private final ExecutorService files = Executors.newSingleThreadExecutor();
    private WebView web;
    private WebMessagePort exportPort;
    private byte[] pendingExport;
    private ValueCallback<Uri[]> pendingOpen;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout surface = new FrameLayout(this);
        surface.setBackgroundColor(Color.rgb(18, 24, 34));
        if (Build.VERSION.SDK_INT >= 35) {
            surface.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(18, 24, 34));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(true);
        web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);

        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!isAcademy(uri)) return error(403, "Forbidden");
                String filename;
                String type;
                if ("/index.html".equals(uri.getPath())) {
                    filename = "index.html";
                    type = "text/html";
                } else if ("/native-export.js".equals(uri.getPath())) {
                    filename = "native-export.js";
                    type = "text/javascript";
                } else {
                    return error(404, "Not Found");
                }
                try {
                    return new WebResourceResponse(type, "utf-8", getAssets().open(filename));
                } catch (IOException missing) {
                    return error(404, "Not Found");
                }
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (isAcademy(uri)) return false;
                if (request.isForMainFrame() && request.hasGesture()
                        && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
                    } catch (ActivityNotFoundException unavailable) {
                        message("Nenhum navegador disponível para abrir esta referência.");
                    }
                }
                return true;
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (isAcademy(Uri.parse(url))) connectExport(view);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (!isAcademy(Uri.parse(view.getUrl() == null ? "" : view.getUrl()))) return false;
                if (pendingOpen != null) pendingOpen.onReceiveValue(null);
                pendingOpen = callback;
                Intent request = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*");
                try {
                    startActivityForResult(request, OPEN_DOCUMENT);
                } catch (ActivityNotFoundException unavailable) {
                    pendingOpen.onReceiveValue(null);
                    pendingOpen = null;
                    message("O seletor de arquivos não está disponível.");
                }
                return true;
            }
        });
        surface.addView(web);
        setContentView(surface);
        web.loadUrl(START);
    }

    private static boolean isAcademy(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPort() == -1
            && uri.getUserInfo() == null;
    }

    private static WebResourceResponse error(int code, String name) {
        return new WebResourceResponse("text/plain", "utf-8", code, name, Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }

    private void connectExport(WebView view) {
        if (exportPort != null) exportPort.close();
        WebMessagePort[] channel = view.createWebMessageChannel();
        exportPort = channel[0];
        exportPort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort sender, WebMessage data) {
                if (sender == exportPort) offerExport(data.getData());
            }
        });
        view.postWebMessage(new WebMessage(CHANNEL_READY, new WebMessagePort[]{channel[1]}), ORIGIN);
    }

    private void offerExport(String value) {
        if (pendingExport != null || value == null || value.length() > 2 * MAX_EXPORT) {
            message("O arquivo já está sendo salvo ou excede o tamanho permitido.");
            return;
        }
        try {
            JSONObject request = new JSONObject(value);
            String name = request.getString("name");
            String suffix = name.toLowerCase(Locale.ROOT);
            if (!name.matches("[a-zA-Z0-9._-]{1,100}") || name.startsWith(".")
                    || !(suffix.endsWith(".json") || suffix.endsWith(".md"))) {
                message("Nome ou formato de exportação inválido.");
                return;
            }
            byte[] bytes = request.getString("text").getBytes(StandardCharsets.UTF_8);
            if (bytes.length > MAX_EXPORT) {
                message("O arquivo excede 8 MB.");
                return;
            }
            pendingExport = bytes;
            Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(suffix.endsWith(".json") ? "application/json" : "text/markdown")
                .putExtra(Intent.EXTRA_TITLE, name);
            startActivityForResult(save, SAVE_DOCUMENT);
        } catch (Exception invalid) {
            pendingExport = null;
            message("Não foi possível abrir a exportação.");
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == OPEN_DOCUMENT && pendingOpen != null) {
            pendingOpen.onReceiveValue(uri == null ? null : new Uri[]{uri});
            pendingOpen = null;
        } else if (request == SAVE_DOCUMENT) {
            byte[] bytes = pendingExport;
            pendingExport = null;
            if (uri == null || bytes == null) return;
            files.execute(() -> writeExport(uri, bytes));
        }
    }

    private void writeExport(Uri uri, byte[] bytes) {
        try (OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
            if (output == null) throw new IOException("Seletor não abriu o arquivo.");
            output.write(bytes);
        } catch (IOException | SecurityException unavailable) {
            runOnUiThread(() -> message("Não foi possível gravar o arquivo."));
            return;
        }
        runOnUiThread(() -> message("Arquivo salvo."));
    }

    private void message(String content) {
        Toast.makeText(this, content, Toast.LENGTH_SHORT).show();
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (pendingOpen != null) pendingOpen.onReceiveValue(null);
        if (exportPort != null) exportPort.close();
        files.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
