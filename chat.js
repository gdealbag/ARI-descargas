// Chat guiado: no es una IA. Hace preguntas fijas y manda las respuestas a la nube.
// Sin nube (o si falla) prepara un correo que envia la persona.
(() => {
  const DUDAS = {
    "¿Qué necesito?": "Windows de 64 bits, una cámara web y buena luz. Procura que se vean tus hombros y tus brazos.",
    "Windows me avisa": "Es porque el programa no está firmado y Windows no lo conoce. Ábrelo solo si lo bajaste de esta página.",
    "¿Se sube mi video?": "No. Todo se procesa en tu computadora. Tus grabaciones se quedan en la carpeta de A.R.I. Solo si aceptas en Ajustes > Compartir, se envían los puntos de tus brazos y manos, nunca la imagen.",
    "No detecta mi brazo": "Prueba con más luz de frente, aléjate hasta que se vean los dos hombros y repite la calibración.",
    "¿Ya hay brazo físico?": "Todavía no. Primero queremos que la detección sea estable; después vendrá el brazo con motores.",
  };
  const PREGUNTAS = {
    idea: ["Idea", "¡Me gusta! ¿Qué te gustaría que hiciera A.R.I.?", "¿Para qué te serviría, o cómo te lo imaginas?"],
    fallo: ["Fallo", "Vaya. ¿Qué pasó?", "¿Qué estabas haciendo justo antes? Si sabes tu versión de A.R.I., ponla también."],
  };
  const caja = document.createElement("div");
  caja.innerHTML = `
    <button class="boton chat-abrir" type="button" aria-haspopup="dialog"><span aria-hidden="true">✦</span>¿Una idea?</button>
    <section class="chat" role="dialog" aria-label="Chat de sugerencias" hidden>
      <header><img src="logo.svg" alt=""><div><strong>Sugerencias</strong><div class="gris" style="font-size:13px">Asistente automático</div></div>
        <button type="button" aria-label="Cerrar el chat">×</button></header>
      <div class="chat-lista" aria-live="polite"></div>
      <div class="chat-opciones"></div>
      <form hidden><textarea rows="2" maxlength="600" aria-label="Tu mensaje" placeholder="Escribe aquí…"></textarea><button>Enviar</button></form>
    </section>`;
  document.body.append(caja);
  const [abrir, chat] = caja.children, [lista, opciones, form] = [...chat.children].slice(1), texto = form.querySelector("textarea");
  let tipo = null, respuestas = [];

  function decir(quien, mensaje) {
    const p = document.createElement("p");
    p.className = quien;
    p.textContent = mensaje;      // nunca como HTML: lo escribe cualquiera
    lista.append(p);
    lista.scrollTop = lista.scrollHeight;
  }
  function ofrecer(lista_, escribir = false) {
    opciones.replaceChildren(...lista_.map(([nombre, accion]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = nombre;
      b.onclick = () => { decir("yo", nombre); accion(); };
      return b;
    }));
    form.hidden = !escribir;
    lista.scrollTop = lista.scrollHeight;
    if (escribir) texto.focus(); else opciones.querySelector("button, a")?.focus();
  }
  const inicio = () => ofrecer([["Tengo una idea", () => empezar("idea")], ["Encontré un fallo", () => empezar("fallo")], ["Tengo una duda", dudas]]);
  function empezar(cual) {
    tipo = cual; respuestas = [];
    decir("ari", PREGUNTAS[tipo][1]);
    ofrecer([], true);
  }
  function dudas() {
    decir("ari", "¿Cuál de estas?");
    ofrecer([...Object.entries(DUDAS).map(([p, r]) => [p, () => { decir("ari", r); ofrecer([["Otra duda", dudas], ["Volver", volver]]); }]), ["Volver", volver]]);
  }
  function volver() { decir("ari", "¿En qué más te ayudo?"); inicio(); }

  function terminar() {
    if (!ARI.nube) return porCorreo("¡Gracias! Ya está escrito.");
    decir("ari", "¿Lo envío? Llegará sin tu nombre ni tu correo, así que no podremos responderte. No pongas datos personales.");
    ofrecer([["Enviar", enviar], ["Mejor por correo", () => porCorreo("De acuerdo.")], ["Cancelar", volver]]);
  }
  async function enviar() {
    ofrecer([]);
    decir("ari", "Enviando…");
    try {
      const r = await fetch(ARI.nube + "/sugerencia", {
        method: "POST", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, uno: respuestas[0], dos: respuestas[1], version: ARI.version }),
      });
      if (!r.ok) throw new Error(r.status);
      const { codigo } = await r.json();
      decir("ari", `¡Recibido, gracias! Si algún día quieres que lo borremos, escríbenos con este código: ${codigo}`);
      ofrecer([["Volver", volver]]);
    } catch {
      porCorreo("No pude enviarlo.");
    }
  }
  function porCorreo(antes) {
    const [nombre, uno, dos] = PREGUNTAS[tipo];
    const cuerpo = `${uno}\n${respuestas[0]}\n\n${dos}\n${respuestas[1]}\n\n(Enviado desde la web de A.R.I., versión ${ARI.version})`;
    decir("ari", `${antes} Pulsa «Abrir mi correo» y envíalo: hasta entonces no nos llega.`);
    ofrecer([["Copiar el texto", () => navigator.clipboard.writeText(cuerpo).then(
      () => decir("ari", `Copiado. Pégalo en un correo para ${ARI.correo}`),
      () => decir("ari", `No pude copiarlo. Escríbenos a ${ARI.correo}`))], ["Empezar de nuevo", volver]]);
    const correo = document.createElement("a");
    correo.textContent = "Abrir mi correo";
    correo.href = `mailto:${ARI.correo}?subject=${encodeURIComponent(`${nombre} para A.R.I.`)}&body=${encodeURIComponent(cuerpo.replace(/\n/g, "\r\n"))}`;
    opciones.prepend(correo);
    correo.focus();
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const mensaje = texto.value.trim();
    if (!mensaje) return;
    texto.value = "";
    decir("yo", mensaje);
    respuestas.push(mensaje);
    if (respuestas.length < 2) { decir("ari", PREGUNTAS[tipo][2]); texto.focus(); } else terminar();
  };
  texto.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };

  function cerrar() { chat.hidden = true; abrir.hidden = false; abrir.focus(); }
  abrir.onclick = () => {
    abrir.hidden = true; chat.hidden = false;
    if (!lista.children.length) { decir("ari", "¡Hola! Soy el asistente de A.R.I. ¿Qué me cuentas?"); inicio(); }
    else (form.hidden ? opciones.querySelector("button, a") : texto)?.focus();
  };
  chat.querySelector("header button").onclick = cerrar;
  chat.onkeydown = (e) => { if (e.key === "Escape") cerrar(); };
})();
