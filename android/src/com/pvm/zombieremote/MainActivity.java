package com.pvm.zombieremote;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Vibrator;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    static final int PORT = 41889;

    private WebView web;
    private final AtomicBoolean discovering = new AtomicBoolean(false);

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#050905"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setKeepScreenOn(true);
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override
            public boolean onLongClick(View v) { return true; }
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "ZR");
        setContentView(web);
        web.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("if(window.zrResume)zrResume();", null);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.zrBack?zrBack():false)", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    // ------------------------------------------------------------ puente JS

    public class Bridge {
        @JavascriptInterface
        public void discover() {
            if (!discovering.compareAndSet(false, true)) return;
            new Thread(new Runnable() {
                @Override
                public void run() {
                    try { runDiscovery(); } catch (Throwable t) { notFound(); } finally { discovering.set(false); }
                }
            }).start();
        }

        @JavascriptInterface
        public void save(String ip, int port) {
            SharedPreferences p = getSharedPreferences("zr", MODE_PRIVATE);
            p.edit().putString("server", ip + ":" + port).apply();
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v != null) v.vibrate(ms);
            } catch (Throwable t) { }
        }

        @JavascriptInterface
        public void showKeyboard() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    web.requestFocus();
                    InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                    if (imm != null) imm.showSoftInput(web, 0);
                }
            });
        }

        @JavascriptInterface
        public void hideKeyboard() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                    if (imm != null) imm.hideSoftInputFromWindow(web.getWindowToken(), 0);
                }
            });
        }
    }

    // ------------------------------------------------------------ búsqueda del servidor

    private void deliver(final String ip, final int port, final String name) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (web == null) return;
                String safe = name == null ? "" : name.replace("\\", "").replace("'", "");
                web.evaluateJavascript("zrFound('" + ip + "'," + port + ",'" + safe + "')", null);
            }
        });
    }

    private void notFound() {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (web != null) web.evaluateJavascript("zrNotFound()", null);
            }
        });
    }

    private static final Pattern NAME = Pattern.compile("\"name\"\\s*:\\s*\"([^\"]*)\"");

    // Devuelve el nombre de la PC si ahí hay un Zombie Server, o null.
    private String ping(String ip, int port, int timeoutMs) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL("http://" + ip + ":" + port + "/api/ping").openConnection();
            c.setConnectTimeout(timeoutMs);
            c.setReadTimeout(timeoutMs + 400);
            if (c.getResponseCode() != 200) return null;
            InputStream in = c.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[512];
            int n;
            while ((n = in.read(buf)) > 0 && bo.size() < 4096) bo.write(buf, 0, n);
            String body = new String(bo.toByteArray(), "UTF-8");
            if (!body.contains("zombie-server")) return null;
            Matcher m = NAME.matcher(body);
            return m.find() ? m.group(1) : ip;
        } catch (Throwable t) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void runDiscovery() throws Exception {
        // 1) el último servidor que funcionó
        String saved = getSharedPreferences("zr", MODE_PRIVATE).getString("server", "");
        if (saved.length() > 0 && saved.contains(":")) {
            String[] p = saved.split(":");
            try {
                String nm = ping(p[0], Integer.parseInt(p[1]), 800);
                if (nm != null) { deliver(p[0], Integer.parseInt(p[1]), nm); return; }
            } catch (NumberFormatException e) { }
        }

        // 2) broadcast UDP en la red local
        List<InetAddress> targets = new ArrayList<InetAddress>();
        targets.add(InetAddress.getByName("255.255.255.255"));
        List<String> prefixes = new ArrayList<String>();
        Enumeration<NetworkInterface> ifs = NetworkInterface.getNetworkInterfaces();
        while (ifs != null && ifs.hasMoreElements()) {
            NetworkInterface ni = ifs.nextElement();
            if (!ni.isUp() || ni.isLoopback()) continue;
            for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                if (ia.getBroadcast() != null) targets.add(ia.getBroadcast());
                InetAddress a = ia.getAddress();
                if (a instanceof Inet4Address && !a.isLoopbackAddress()) {
                    String h = a.getHostAddress();
                    prefixes.add(h.substring(0, h.lastIndexOf('.') + 1));
                }
            }
        }
        DatagramSocket sock = new DatagramSocket();
        try {
            sock.setBroadcast(true);
            sock.setSoTimeout(350);
            byte[] msg = "ZOMBIE_DISCOVER".getBytes("UTF-8");
            for (int round = 0; round < 4; round++) {
                for (InetAddress t : targets) {
                    try { sock.send(new DatagramPacket(msg, msg.length, t, PORT)); } catch (Throwable e) { }
                }
                long end = System.currentTimeMillis() + 800;
                while (System.currentTimeMillis() < end) {
                    try {
                        byte[] rb = new byte[256];
                        DatagramPacket rp = new DatagramPacket(rb, rb.length);
                        sock.receive(rp);
                        String r = new String(rp.getData(), 0, rp.getLength(), "UTF-8");
                        if (r.startsWith("ZOMBIE_SERVER|")) {
                            String[] parts = r.split("\\|");
                            int port = parts.length > 2 ? Integer.parseInt(parts[2].trim()) : PORT;
                            deliver(rp.getAddress().getHostAddress(), port, parts.length > 1 ? parts[1] : "");
                            return;
                        }
                    } catch (SocketTimeoutException e) { }
                }
            }
        } finally {
            sock.close();
        }

        // 3) respaldo: probar todas las direcciones de la red (x.x.x.1 a x.x.x.254)
        ExecutorService pool = Executors.newFixedThreadPool(48);
        try {
            List<Future<String[]>> fs = new ArrayList<Future<String[]>>();
            for (final String pre : prefixes) {
                for (int i = 1; i <= 254; i++) {
                    final String ip = pre + i;
                    fs.add(pool.submit(new Callable<String[]>() {
                        @Override
                        public String[] call() {
                            String nm = ping(ip, PORT, 350);
                            return nm == null ? null : new String[] { ip, nm };
                        }
                    }));
                }
            }
            for (Future<String[]> f : fs) {
                try {
                    String[] r = f.get(20, TimeUnit.SECONDS);
                    if (r != null) { deliver(r[0], PORT, r[1]); return; }
                } catch (Throwable e) { }
            }
        } finally {
            pool.shutdownNow();
        }
        notFound();
    }
}
