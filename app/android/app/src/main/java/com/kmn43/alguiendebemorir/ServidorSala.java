package com.kmn43.alguiendebemorir;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/* Servidor HTTP mínimo del móvil anfitrión. Sirve los archivos del juego y pasa cada llamada a /api/...
   y cada canal de eventos (/api/eventos) a la sala, que vive en JavaScript (puente.js).
   Es Java puro (sin Android) para poder probarlo también en el ordenador. */
public class ServidorSala {
    public interface Archivos { byte[] lee(String ruta) throws IOException; }   // null si no existe
    public interface Puente {
        void peticion(int id, String ruta, String cuerpo);
        void canal(int canal, String ficha, int desde);
        void cierre(int canal);
    }

    private static final Map<String, String> TIPOS = new HashMap<>();
    static {
        TIPOS.put("html", "text/html; charset=utf-8"); TIPOS.put("js", "text/javascript; charset=utf-8"); TIPOS.put("css", "text/css; charset=utf-8");
        TIPOS.put("png", "image/png"); TIPOS.put("svg", "image/svg+xml"); TIPOS.put("json", "application/json");
    }

    private final int puerto; private final Archivos archivos; private final Puente puente;
    private ServerSocket server;
    private final ExecutorService hilos = Executors.newCachedThreadPool();
    private final ScheduledExecutorService latido = Executors.newSingleThreadScheduledExecutor();
    private final AtomicInteger ids = new AtomicInteger();
    private final Map<Integer, CompletableFuture<String[]>> pendientes = new ConcurrentHashMap<>();
    private final Map<Integer, Canal> canales = new ConcurrentHashMap<>();

    private static class Canal {
        final Socket s; final OutputStream out; boolean cabecera = false, cerrado = false;
        Canal(Socket s) throws IOException { this.s = s; this.out = s.getOutputStream(); }
    }

    public ServidorSala(int puerto, Archivos archivos, Puente puente) { this.puerto = puerto; this.archivos = archivos; this.puente = puente; }

    public synchronized void arranca() throws IOException {
        if (server != null) return;
        server = new ServerSocket();
        server.setReuseAddress(true);
        server.bind(new InetSocketAddress("0.0.0.0", puerto));
        final ServerSocket ss = server;
        hilos.execute(() -> {
            while (!ss.isClosed()) {
                try { Socket s = ss.accept(); hilos.execute(() -> atiende(s)); }
                catch (IOException e) { if (ss.isClosed()) return; }
            }
        });
        latido.scheduleAtFixedRate(() -> { for (Integer c : canales.keySet()) envia(c, ": sigo\n\n", true); }, 15, 15, TimeUnit.SECONDS);
    }

    public synchronized void para() {
        try { if (server != null) server.close(); } catch (IOException ignored) {}
        server = null;
        for (Integer c : new ArrayList<>(canales.keySet())) cierra(c);
        latido.shutdownNow(); hilos.shutdownNow();
    }

    /* respuestas que llegan desde JavaScript */
    public void responde(int id, int estado, String json) { CompletableFuture<String[]> f = pendientes.remove(id); if (f != null) f.complete(new String[]{ String.valueOf(estado), json }); }
    public void escribe(int canal, String texto) { envia(canal, texto, false); }
    public void cierra(int canal) {
        Canal c = canales.remove(canal); if (c == null) return;
        synchronized (c) {
            try { if (!c.cabecera) c.out.write(cabecera(404, "text/plain; charset=utf-8", 0, false)); c.out.flush(); } catch (IOException ignored) {}
            c.cerrado = true; try { c.s.close(); } catch (IOException ignored) {}
        }
    }

    private void envia(int canal, String texto, boolean soloSiAbierto) {
        Canal c = canales.get(canal); if (c == null) return;
        synchronized (c) {
            if (c.cerrado || (soloSiAbierto && !c.cabecera)) return;
            try {
                if (!c.cabecera) { c.out.write(cabeceraEventos()); c.cabecera = true; }
                c.out.write(texto.getBytes(StandardCharsets.UTF_8)); c.out.flush();
            } catch (IOException e) { c.cerrado = true; try { c.s.close(); } catch (IOException ignored) {} }
        }
    }

    /* ---------- una conexión ---------- */
    private void atiende(Socket s) {
        try {
            s.setSoTimeout(20000);
            InputStream in = new BufferedInputStream(s.getInputStream());
            String linea = leeLinea(in); if (linea == null) { s.close(); return; }
            String[] partes = linea.split(" ");
            if (partes.length < 2) { s.close(); return; }
            String metodo = partes[0], destino = partes[1];
            Map<String, String> cab = new HashMap<>();
            for (String l; (l = leeLinea(in)) != null && !l.isEmpty(); ) {
                int i = l.indexOf(':'); if (i > 0) cab.put(l.substring(0, i).trim().toLowerCase(Locale.ROOT), l.substring(i + 1).trim());
                if (cab.size() > 60) { s.close(); return; }
            }
            String ruta = destino, consulta = "";
            int q = destino.indexOf('?'); if (q >= 0) { ruta = destino.substring(0, q); consulta = destino.substring(q + 1); }

            if (ruta.equals("/api/eventos") && metodo.equals("GET")) { abreCanal(s, in, consulta, cab); return; }
            OutputStream out = s.getOutputStream();
            if (ruta.startsWith("/api/") && metodo.equals("POST")) {
                int largo = 0; try { largo = Integer.parseInt(cab.getOrDefault("content-length", "0")); } catch (NumberFormatException ignored) {}
                if (largo < 0 || largo > 100_000) { out.write(cabecera(413, "text/plain", 0, false)); s.close(); return; }
                byte[] cuerpo = new byte[largo];
                for (int n = 0, k; n < largo; n += k) { k = in.read(cuerpo, n, largo - n); if (k < 0) { s.close(); return; } }
                int id = ids.incrementAndGet();
                CompletableFuture<String[]> f = new CompletableFuture<>(); pendientes.put(id, f);
                puente.peticion(id, ruta.substring(5), new String(cuerpo, StandardCharsets.UTF_8));
                String[] r;
                try { r = f.get(15, TimeUnit.SECONDS); } catch (Exception e) { pendientes.remove(id); r = new String[]{ "503", "{\"error\":\"La sala no responde.\"}" }; }
                byte[] b = r[1].getBytes(StandardCharsets.UTF_8);
                out.write(cabecera(Integer.parseInt(r[0]), "application/json", b.length, true)); out.write(b); out.flush(); s.close(); return;
            }
            if (metodo.equals("GET")) { sirve(out, ruta); s.close(); return; }
            out.write(cabecera(405, "text/plain", 0, false)); s.close();
        } catch (IOException e) { try { s.close(); } catch (IOException ignored) {} }
    }

    private void sirve(OutputStream out, String ruta) throws IOException {
        if (ruta.equals("/")) ruta = "/index.html";
        String f = ruta.substring(1);
        String ext = f.contains(".") ? f.substring(f.lastIndexOf('.') + 1) : "";
        byte[] b = null;
        if (f.matches("[A-Za-z0-9_-]+\\.[a-z0-9]+") && TIPOS.containsKey(ext)) b = archivos.lee(f);
        if (b == null) { byte[] no = "No existe".getBytes(StandardCharsets.UTF_8); out.write(cabecera(404, "text/plain; charset=utf-8", no.length, false)); out.write(no); out.flush(); return; }
        if (f.equals("index.html")) {
            String h = new String(b, StandardCharsets.UTF_8).replace("<script src=\"barrio.js\"></script>", "<script>window.RED = true</script>\n<script src=\"barrio.js\"></script>");
            b = h.getBytes(StandardCharsets.UTF_8);
        }
        out.write(cabecera(200, TIPOS.get(ext), b.length, true)); out.write(b); out.flush();
    }

    private void abreCanal(Socket s, InputStream in, String consulta, Map<String, String> cab) throws IOException {
        String ficha = "";
        for (String par : consulta.split("&")) if (par.startsWith("t=")) ficha = URLDecoder.decode(par.substring(2), "UTF-8");
        int desde = -1; try { desde = Integer.parseInt(cab.getOrDefault("last-event-id", "-1")); } catch (NumberFormatException ignored) {}
        int id = ids.incrementAndGet();
        canales.put(id, new Canal(s));
        s.setSoTimeout(0);
        puente.canal(id, ficha, desde);
        /* el canal sigue abierto hasta que el móvil lo cierra */
        try { while (in.read() != -1) { } } catch (IOException ignored) {}
        Canal c = canales.remove(id);
        if (c != null) { synchronized (c) { c.cerrado = true; } try { s.close(); } catch (IOException ignored) {} puente.cierre(id); }
    }

    private static byte[] cabecera(int estado, String tipo, int largo, boolean sinCache) {
        String texto = estado == 200 ? "OK" : estado == 404 ? "Not Found" : "Error";
        return ("HTTP/1.1 " + estado + " " + texto + "\r\nContent-Type: " + tipo + "\r\nContent-Length: " + largo +
            (sinCache ? "\r\nCache-Control: no-store" : "") + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8);
    }
    private static byte[] cabeceraEventos() {
        return "HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-cache\r\nConnection: keep-alive\r\n\r\n".getBytes(StandardCharsets.UTF_8);
    }
    private static String leeLinea(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder(); int c;
        while ((c = in.read()) != -1) { if (c == '\n') break; if (c != '\r') b.append((char) c); if (b.length() > 8192) throw new IOException("línea larga"); }
        return c == -1 && b.length() == 0 ? null : b.toString();
    }

    /* direcciones IPv4 del móvil, con el nombre de su interfaz (ap0, wlan0…) */
    public static List<String[]> direcciones() {
        List<String[]> r = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) r.add(new String[]{ n.getName(), a.getHostAddress() });
            }
        } catch (SocketException ignored) {}
        return r;
    }
}
