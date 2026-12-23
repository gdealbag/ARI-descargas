// Version, boton de descarga y animacion del movimiento real.
document.querySelectorAll("[data-version]").forEach((e) => { e.textContent = ARI.version; });

if (ARI.descarga) {
  const boton = document.getElementById("descarga");
  boton.href = ARI.descarga;
  boton.textContent = "Descargar A.R.I. " + ARI.version;
  boton.removeAttribute("aria-disabled");
}

(() => {
  const lienzo = document.getElementById("demo"), boton = document.getElementById("demo-boton");
  const c = lienzo.getContext("2d");
  const DEDOS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17, 0], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
  const fin = MOVIMIENTO[MOVIMIENTO.length - 1][0];
  let segundo = 0, antes = 0, activo = !matchMedia("(prefers-reduced-motion: reduce)").matches, visible = false, pedido = 0;

  // La grabacion tiene unas 14 imagenes por segundo: entre dos se reparte el camino.
  const entre = (a, b, k) => (a && b ? a.map((p, i) => (p && b[i] ? [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k] : p)) : a);
  const a = (p) => [160 + p[0] * 1.5, p[1] * 1.5];      // de 640x480 al centro de 1280x720

  function linea(puntos, ids, ancho, color) {
    const buenos = ids.map((i) => puntos[i]);
    if (buenos.some((p) => !p)) return;
    c.beginPath();
    buenos.forEach((p) => c.lineTo(...a(p)));
    c.lineWidth = ancho; c.strokeStyle = color; c.stroke();
  }
  function punto(p, radio, color) {
    if (!p) return;
    c.beginPath(); c.arc(...a(p), radio, 0, 7); c.fillStyle = color; c.fill();
  }
  function dibujar() {
    let n = MOVIMIENTO.findIndex((m) => m[0] > segundo);
    if (n < 1) n = 1;
    const [t0, ...uno] = MOVIMIENTO[n - 1], [t1, ...dos] = MOVIMIENTO[n];
    const [cuerpo, ...manos] = uno.map((x, i) => entre(x, dos[i], (segundo - t0) / (t1 - t0)));
    c.fillStyle = "#0A0A0A"; c.fillRect(0, 0, 1280, 720);
    c.fillStyle = "#242424";
    for (let x = 14; x < 1280; x += 36) for (let y = 14; y < 720; y += 36) c.fillRect(x, y, 2, 2);
    c.lineCap = c.lineJoin = "round";
    linea(cuerpo, [0, 1], 6, "#454545");
    for (const ids of [[0, 2, 4], [1, 3, 5]]) {
      linea(cuerpo, ids, 10, "#C8C8C8");
      ids.forEach((i) => { punto(cuerpo[i], 14, "#F5F5F5"); punto(cuerpo[i], 9, "#0A0A0A"); });
    }
    manos.filter(Boolean).forEach((mano) => {
      DEDOS.forEach((d) => linea(mano, d, 4, "#A3A3A3"));
      mano.forEach((p) => punto(p, 5, "#FFFFFF"));
    });
  }
  function paso(ahora) {
    segundo = (segundo + Math.min(0.1, (ahora - antes) / 1000)) % fin;
    antes = ahora;
    dibujar();
    pedido = requestAnimationFrame(paso);
  }
  function actualizar() {      // solo gasta procesador si se ve y no esta en pausa
    cancelAnimationFrame(pedido);
    boton.textContent = activo ? "Pausar" : "Reproducir";
    if (activo && visible) { antes = performance.now(); pedido = requestAnimationFrame(paso); }
  }
  boton.onclick = () => { activo = !activo; actualizar(); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; actualizar(); }).observe(lienzo);
  dibujar();
  actualizar();
})();
