package fc.ballszn.app;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Une dos teléfonos de la misma red wifi, sin pasar por internet. Una línea de texto por mensaje. No usa nada de Android: se prueba en el PC. */
public final class Link {
  public interface Listener { void on(String kind, String text); }
  private static final int PORT = 45871, FINDER = 45872, LONGEST = 2_000_000;
  private static final String ASK = "BALLSZN?", ANSWER = "BALLSZN!";
  private final Listener out;
  private ExecutorService writer;
  private ServerSocket server;
  private DatagramSocket finder;
  private Socket peer;
  /** Cada partida nueva o cancelada sube el turno: los hilos viejos se callan. */
  private volatile int turn;

  public Link(Listener out) { this.out = out; }

  private synchronized void emit(int mine, String kind, String text) { if (mine == turn) out.on(kind, text); }

  /** Espera a la otra persona y contesta a quien busca partidas. */
  public synchronized void host(String name) {
    close();
    final int mine = turn;
    try {
      final ServerSocket s = server = new ServerSocket();
      s.setReuseAddress(true);
      s.bind(new InetSocketAddress(PORT), 1);
      start(() -> {
        try { Socket one = s.accept(); s.close(); stopFinder(); open(mine, one); } catch (IOException e) { /* cancelada */ }
      });
    } catch (IOException e) { emit(mine, "fallo", "No se pudo crear la partida"); return; }
    emit(mine, "direccion", String.join(" o ", addresses(false)));
    try {
      final DatagramSocket d = finder = new DatagramSocket(null);
      d.setReuseAddress(true);
      d.bind(new InetSocketAddress(FINDER));
      start(() -> {
        byte[] reply = (ANSWER + clean(name)).getBytes(StandardCharsets.UTF_8);
        DatagramPacket p = new DatagramPacket(new byte[256], 256);
        try {
          while (mine == turn) {
            p.setLength(256);
            d.receive(p);
            if (text(p).equals(ASK)) d.send(new DatagramPacket(reply, reply.length, p.getSocketAddress()));
          }
        } catch (IOException e) { /* cerrado */ }
      });
    } catch (IOException e) { /* sin búsqueda: queda la dirección a mano */ }
  }

  /** Pregunta por la red quién ha creado una partida; avisa con «ip|nombre». */
  public synchronized void search() {
    close();
    final int mine = turn;
    try {
      final DatagramSocket d = finder = new DatagramSocket();
      d.setBroadcast(true);
      start(() -> {
        byte[] ask = ASK.getBytes(StandardCharsets.UTF_8);
        while (mine == turn && !d.isClosed()) {
          for (String to : addresses(true)) try { d.send(new DatagramPacket(ask, ask.length, InetAddress.getByName(to), FINDER)); } catch (IOException e) { /* esa red no deja */ }
          try { Thread.sleep(700); } catch (InterruptedException e) { return; }
        }
      });
      start(() -> {
        DatagramPacket p = new DatagramPacket(new byte[256], 256);
        try {
          while (mine == turn) {
            p.setLength(256);
            d.receive(p);
            String t = text(p);
            if (t.startsWith(ANSWER)) emit(mine, "partida", p.getAddress().getHostAddress() + "|" + clean(t.substring(ANSWER.length())));
          }
        } catch (IOException e) { /* cerrado */ }
      });
    } catch (IOException e) { emit(mine, "fallo", "No se pudo buscar en la red"); }
  }

  /** Solo direcciones de una red de casa: nunca sale a internet. */
  public synchronized void join(String address) {
    close();
    final int mine = turn;
    start(() -> {
      try {
        if (!address.matches("\\d{1,3}(\\.\\d{1,3}){3}")) throw new IOException();
        InetAddress at = InetAddress.getByName(address);
        if (!at.isSiteLocalAddress() && !at.isLoopbackAddress() && !at.isLinkLocalAddress()) throw new IOException();
        Socket s = new Socket();
        s.connect(new InetSocketAddress(at, PORT), 4000);
        open(mine, s);
      } catch (IOException e) { emit(mine, "fallo", "No se pudo entrar en esa partida"); }
    });
  }

  private void open(int mine, Socket s) throws IOException {
    synchronized (this) {
      if (mine != turn) { s.close(); return; }
      s.setTcpNoDelay(true);
      peer = s;
      writer = Executors.newSingleThreadExecutor();
    }
    emit(mine, "unidos", "");
    try (BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8))) {
      StringBuilder line = new StringBuilder();
      for (int c; (c = in.read()) >= 0;) {
        if (c == '\n') { emit(mine, "texto", line.toString()); line.setLength(0); }
        else if (line.length() < LONGEST) line.append((char) c);
        else throw new IOException();
      }
    } catch (IOException e) { /* se cortó */ }
    emit(mine, "cortado", "");
  }

  public synchronized void send(String text) {
    final Socket s = peer;
    if (s == null || writer == null || writer.isShutdown()) return;
    final byte[] data = (text.replace('\n', ' ') + '\n').getBytes(StandardCharsets.UTF_8);
    writer.execute(() -> {
      try { OutputStream o = s.getOutputStream(); o.write(data); o.flush(); } catch (IOException e) { try { s.close(); } catch (IOException x) { /* ya estaba */ } }
    });
  }

  private synchronized void stopFinder() { if (finder != null) { finder.close(); finder = null; } }
  public synchronized void close() {
    turn++;
    stopFinder();
    if (writer != null) { writer.shutdown(); writer = null; }
    try { if (server != null) server.close(); } catch (IOException e) { /* ya estaba */ }
    try { if (peer != null) peer.close(); } catch (IOException e) { /* ya estaba */ }
    server = null;
    peer = null;
  }

  private static void start(Runnable r) { Thread t = new Thread(r, "ballszn-red"); t.setDaemon(true); t.start(); }
  private static String text(DatagramPacket p) { return new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8); }
  private static String clean(String name) { String n = name.replaceAll("[|\\p{Cntrl}]", " ").trim(); return n.length() > 24 ? n.substring(0, 24) : n; }
  /** Direcciones de este teléfono en la red de casa, o las de difusión para preguntar a todos. */
  private static Set<String> addresses(boolean broadcast) {
    Set<String> found = new LinkedHashSet<>();
    try {
      List<NetworkInterface> cards = new ArrayList<>(Collections.list(NetworkInterface.getNetworkInterfaces()));
      // La wifi antes que cualquier otra.
      cards.sort((a, b) -> Boolean.compare(b.getName().startsWith("wlan"), a.getName().startsWith("wlan")));
      for (NetworkInterface n : cards) {
        if (!n.isUp() || n.isLoopback()) continue;
        for (InterfaceAddress a : n.getInterfaceAddresses()) {
          if (!(a.getAddress() instanceof Inet4Address) || !a.getAddress().isSiteLocalAddress()) continue;
          InetAddress to = broadcast ? a.getBroadcast() : a.getAddress();
          if (to != null) found.add(to.getHostAddress());
        }
      }
    } catch (IOException e) { /* sin red */ }
    if (broadcast) { found.add("255.255.255.255"); found.add("127.0.0.1"); }
    return found;
  }
}
