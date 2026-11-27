(() => {
  if (typeof datos === "undefined") {
    console.warn("No se ha encontrado el objeto global 'datos'.");
    return;
  }

  const clavesDisponibles = Object.keys(datos).filter(
    (clave) => typeof datos[clave] === "object" && datos[clave] !== null
  );
  if (!clavesDisponibles.length) return;

  function resolverClavePeriodo(pista) {
    if (pista && datos[pista]) return pista;

    const normalizada = String(pista || "")
      .toLowerCase()
      .replace(/[\s_-]/g, "");

    if (normalizada.includes("4sem")) {
      return (
        clavesDisponibles.find((k) => k.toLowerCase().replace(/[\s_-]/g, "").includes("4sem")) ||
        clavesDisponibles.find((k) => k.toLowerCase().includes("4")) ||
        clavesDisponibles[0]
      );
    }

    if (normalizada.includes("6mes")) {
      return (
        clavesDisponibles.find((k) => k.toLowerCase().replace(/[\s_-]/g, "").includes("6mes")) ||
        clavesDisponibles.find((k) => k.toLowerCase().includes("6")) ||
        clavesDisponibles[1] ||
        clavesDisponibles[0]
      );
    }

    if (normalizada.includes("2026")) {
      return (
        clavesDisponibles.find((k) => k.toLowerCase().includes("2026")) ||
        clavesDisponibles[2] ||
        clavesDisponibles[0]
      );
    }

    if (normalizada.includes("siempre")) {
      return (
        clavesDisponibles.find((k) => k.toLowerCase().includes("siempre")) ||
        clavesDisponibles[3] ||
        clavesDisponibles[0]
      );
    }

    return clavesDisponibles[0];
  }

  let periodoActual = resolverClavePeriodo("4sem");

  const estadoGraficos = {
    canciones: { metrica: "reproducciones", mostrarTodos: false },
    artistas: { metrica: "reproducciones", mostrarTodos: false }
  };

  function calcularRatio(fila) {
    const repros = Number(fila[3]) || 0;
    const minutos = Number(fila[4]) || 0;
    if (fila[5] !== undefined && fila[5] !== null && fila[5] !== "") {
      const ratioDirecto = Number(String(fila[5]).replace(",", "."));
      if (!Number.isNaN(ratioDirecto)) return ratioDirecto.toFixed(2);
    }
    return repros > 0 ? (minutos / repros).toFixed(2) : "0.00";
  }

  function renderizarResumenGeneral(bloque) {
    const lista = document.getElementById("lista-resumen") || document.getElementById("resumen-general");
    if (!lista) return;

    const r = bloque.resumen || {};
    const items = [
      ["Reproducciones", r.reproducciones],
      ["Minutos reproducidos", r.minutos],
      ["Horas reproducidas", r.horas],
      ["Número de canciones diferentes", r.cancionesDiferentes],
      ["Número de artistas diferentes", r.artistasDiferentes],
      ["Número de álbumes diferentes", r.albumesDiferentes]
    ].filter(([, val]) => val !== undefined && val !== null && val !== "");

    lista.innerHTML = items
      .map(([etiqueta, valor]) => `<li>${etiqueta}: ${valor}</li>`)
      .join("");
  }

  function renderizarTablaCanciones(bloque) {
    const tbody = document.getElementById("cuerpo-canciones");
    if (!tbody) return;

    const filas = Array.isArray(bloque.canciones) ? bloque.canciones : [];
    tbody.innerHTML = filas
      .map((fila, idx) => {
        const pos = fila[0] ?? idx + 1;
        const cancion = fila[1] ?? "";
        const artista = fila[2] ?? "";
        const repros = fila[3] ?? 0;
        const minutos = fila[4] ?? 0;
        const ratio = calcularRatio(fila);

        return `
          <tr>
            <td>${pos}</td>
            <td>${cancion}</td>
            <td>${artista}</td>
            <td>${repros}</td>
            <td>${minutos}</td>
            <td>${ratio}</td>
          </tr>
        `;
      })
      .join("");
  }

function renderizarTablaArtistas(bloque) {
    const tbody = document.getElementById("cuerpo-artistas");
    if (!tbody) return;

    const filas = Array.isArray(bloque.artistas) ? bloque.artistas : [];
    tbody.innerHTML = filas
      .map((fila, idx) => {
        const pos = fila[0] ?? idx + 1;
        const artista = fila[1] ?? "";
        const repros = Number(fila[2]) || 0;
        const minutos = Number(fila[3]) || 0;
        const ratio = repros > 0 ? (minutos / repros).toFixed(2) : "0.00";

        return `
          <tr>
            <td>${pos}</td>
            <td>${artista}</td>
            <td>${repros}</td>
            <td>${minutos}</td>
            <td>${ratio}</td>
          </tr>
        `;
      })
      .join("");
  }

function obtenerValorMetrica(fila, tipo, metrica) {
    const esArtista = tipo === "artistas";
    const repros = esArtista ? Number(fila[2]) || 0 : Number(fila[3]) || 0;
    const minutos = esArtista ? Number(fila[3]) || 0 : Number(fila[4]) || 0;

    if (metrica === "minutos") return minutos;
    if (metrica === "ratio") {
      return repros > 0 ? Number((minutos / repros).toFixed(2)) : 0;
    }
    return repros;
  }

  function formatearValorMetrica(valor, metrica) {
    if (metrica === "minutos") return `${Number(valor).toLocaleString("es-ES")} min`;
    if (metrica === "ratio") return `${Number(valor).toFixed(2)} min/repr.`;
    return `${Number(valor).toLocaleString("es-ES")} repros`;
  }

  function etiquetaMetrica(metrica) {
    if (metrica === "minutos") return "Minutos de escucha";
    if (metrica === "ratio") return "Min / Repro";
    return "Reproducciones";
  }

  function actualizarResumenPeriodo(clavePeriodo) {
    const resumenEl = document.getElementById("resumen-periodo");
    if (!resumenEl) return;

    const claveReal = resolverClavePeriodo(clavePeriodo);
    const bloque = datos[claveReal];
    if (!bloque) return;

    const canciones = Array.isArray(bloque.canciones) ? bloque.canciones : [];
    const totalReprosTop25 = canciones.reduce((acc, item) => acc + (Number(item[3]) || 0), 0);
    const totalMinutosTop25 = canciones.reduce((acc, item) => acc + (Number(item[4]) || 0), 0);
    const mediaGlobal =
      totalReprosTop25 > 0 ? (totalMinutosTop25 / totalReprosTop25).toFixed(2) : "0.00";
    const etiquetaPeriodo = bloque.etiqueta || claveReal;

    resumenEl.innerHTML = `
      <span class="summary-pill">Periodo: <strong>${etiquetaPeriodo}</strong></span>
      <span class="summary-pill">Reproducciones (Top 25): <strong>${totalReprosTop25.toLocaleString("es-ES")}</strong></span>
      <span class="summary-pill">Minutos (Top 25): <strong>${totalMinutosTop25.toLocaleString("es-ES")} min</strong></span>
      <span class="summary-pill">Media global: <strong>${mediaGlobal} min/repr.</strong></span>
    `;
  }

  function renderizarGrafico(tipo) {
    const esCanciones = tipo === "canciones";
    const contenedor = document.getElementById(
      esCanciones ? "grafico-canciones" : "grafico-artistas"
    );
    const tituloEl = document.getElementById(
      esCanciones ? "titulo-grafico-canciones" : "titulo-grafico-artistas"
    );
    const cajaGrafico = document.querySelector(`.chart-box[data-chart-target="${tipo}"]`);

    if (!contenedor) return;

    const bloque = datos[periodoActual];
    const listaOriginal = bloque && Array.isArray(bloque[tipo]) ? bloque[tipo] : [];
    const config = estadoGraficos[tipo];
    const metrica = config.metrica;

    if (cajaGrafico) {
      cajaGrafico.setAttribute("data-metric", metrica);
    }

    if (tituloEl) {
      const nombrePeriodo = (bloque && bloque.etiqueta) || periodoActual;
      const nombreTipo = esCanciones ? "Canciones" : "Artistas";
      tituloEl.textContent = `${nombrePeriodo} — ${etiquetaMetrica(metrica)} (${nombreTipo})`;
    }

    contenedor.style.opacity = "0.35";

    const elementosOrdenados = listaOriginal
      .map((fila, indiceOriginal) => {
        const nombre = fila[1] || (esCanciones ? "Sin título" : "Artista desconocido");
        const subtitulo = esCanciones ? fila[2] || "" : "";
        const valor = obtenerValorMetrica(fila, metrica);
        return {
          posicion: Number(fila[0]) || indiceOriginal + 1,
          nombre,
          subtitulo,
          valor
        };
      })
      .sort((a, b) => b.valor - a.valor);

    const limite = config.mostrarTodos ? elementosOrdenados.length : Math.min(10, elementosOrdenados.length);
    const visibles = elementosOrdenados.slice(0, limite);
    const maximo = visibles.length > 0 ? Math.max(...visibles.map((item) => item.valor), 1) : 1;

    if (!visibles.length) {
      contenedor.innerHTML = `<p class="chart-sub">No hay datos disponibles para este periodo.</p>`;
      contenedor.style.opacity = "1";
      return;
    }

const filasHTML = visibles
      .map((item, idx) => {
        const porcentaje = Math.max(2, Math.min(100, (item.valor / maximo) * 100));
        const pctLider = maximo > 0 ? Math.round((item.valor / maximo) * 100) : 0;
        const textoComparativa = idx === 0 ? "Líder" : `${pctLider}% del #1`;
        const subHTML = item.subtitulo
          ? `<span class="chart-sub">${item.subtitulo}</span>`
          : "";

        return `
          <div class="chart-row" data-rank="${idx + 1}">
            <div class="chart-label-wrap">
              <span class="chart-name">${idx + 1}. ${item.nombre}</span>
              ${subHTML}
            </div>
            <div class="chart-track">
              <div class="chart-fill" style="width: ${porcentaje.toFixed(2)}%;"></div>
            </div>
            <div class="chart-value-wrap">
              <span class="chart-value">${formatearValorMetrica(item.valor, metrica)}</span>
              <span class="chart-compare">${textoComparativa}</span>
            </div>
          </div>
        `;
      })
      .join("");

    const botonTexto = config.mostrarTodos
      ? "Ver Top 10"
      : `Ver los ${Math.min(25, elementosOrdenados.length)}`;

    const botonHTML =
      elementosOrdenados.length > 10
        ? `<button type="button" class="chart-more-btn" data-chart-toggle="${tipo}">${botonTexto}</button>`
        : "";

    contenedor.innerHTML = `${filasHTML}${botonHTML}`;

    const btnToggle = contenedor.querySelector(`[data-chart-toggle="${tipo}"]`);
    if (btnToggle) {
      btnToggle.addEventListener("click", () => {
        config.mostrarTodos = !config.mostrarTodos;
        renderizarGrafico(tipo);
      });
    }

    requestAnimationFrame(() => {
      contenedor.style.opacity = "1";
    });
  }

  function actualizarGraficos(nuevaClavePeriodo) {
    periodoActual = resolverClavePeriodo(nuevaClavePeriodo);
    renderizarGrafico("canciones");
    renderizarGrafico("artistas");
  }

  function aplicarPeriodo(pistaPeriodo) {
    const claveReal = resolverClavePeriodo(pistaPeriodo);
    const bloque = datos[claveReal];
    if (!bloque) return;

    periodoActual = claveReal;
    const etiqueta = bloque.etiqueta || claveReal;

    const tituloResumen = document.getElementById("titulo-resumen");
    const tituloCanciones = document.getElementById("titulo-canciones");
    const tituloArtistas = document.getElementById("titulo-artistas");

    if (tituloResumen) tituloResumen.textContent = `${etiqueta} — Resumen General`;
    if (tituloCanciones) tituloCanciones.textContent = `${etiqueta} — Top 25 Canciones`;
    if (tituloArtistas) tituloArtistas.textContent = `${etiqueta} — Top 25 Artistas`;

    renderizarResumenGeneral(bloque);
    renderizarTablaCanciones(bloque);
    renderizarTablaArtistas(bloque);
    actualizarResumenPeriodo(claveReal);
    actualizarGraficos(claveReal);
    renderizarDestacadosPeriodo(bloque);
    aplicarFiltroTabla("canciones");
    aplicarFiltroTabla("artistas");
  }
  const estadoFiltros = {
    canciones: "",
    artistas: ""
  };

  function obtenerMejorPorMetrica(lista, esArtista, metrica) {
    if (!Array.isArray(lista) || !lista.length) return null;

    let mejor = null;
    let mejorValor = -Infinity;

    lista.forEach((fila, idx) => {
      const repros = esArtista ? Number(fila[2]) || 0 : Number(fila[3]) || 0;
      const minutos = esArtista ? Number(fila[3]) || 0 : Number(fila[4]) || 0;
      const ratio = repros > 0 ? minutos / repros : 0;

      let valor = repros;
      if (metrica === "minutos") valor = minutos;
      if (metrica === "ratio") valor = ratio;

      if (valor > mejorValor) {
        mejorValor = valor;
        mejor = {
          pos: fila[0] ?? idx + 1,
          nombre: fila[1] ?? "Sin nombre",
          subtitulo: esArtista ? "" : fila[2] ?? "",
          repros,
          minutos,
          ratio
        };
      }
    });

    return mejor;
  }

  function renderizarDestacadosPeriodo(bloque) {
    const cont = document.getElementById("destacados-periodo");
    if (!cont) return;

    const canciones = Array.isArray(bloque.canciones) ? bloque.canciones : [];
    const artistas = Array.isArray(bloque.artistas) ? bloque.artistas : [];

    const topCancionRepros = obtenerMejorPorMetrica(canciones, false, "reproducciones");
    const topCancionMinutos = obtenerMejorPorMetrica(canciones, false, "minutos");
    const topArtistaRepros = obtenerMejorPorMetrica(artistas, true, "reproducciones");
    const topArtistaRatio = obtenerMejorPorMetrica(artistas, true, "ratio");

    const tarjetas = [
      topCancionRepros && {
        etiqueta: "Canción más escuchada",
        titulo: topCancionRepros.nombre,
        sub: topCancionRepros.subtitulo,
        stat: `${topCancionRepros.repros.toLocaleString("es-ES")} repros · ${topCancionRepros.minutos.toLocaleString("es-ES")} min`
      },
      topCancionMinutos && {
        etiqueta: "Más minutos (canción)",
        titulo: topCancionMinutos.nombre,
        sub: topCancionMinutos.subtitulo,
        stat: `${topCancionMinutos.minutos.toLocaleString("es-ES")} min · ${topCancionMinutos.ratio.toFixed(2)} min/repr.`
      },
      topArtistaRepros && {
        etiqueta: "Artista #1",
        titulo: topArtistaRepros.nombre,
        sub: `${topArtistaRepros.minutos.toLocaleString("es-ES")} min totales`,
        stat: `${topArtistaRepros.repros.toLocaleString("es-ES")} repros`
      },
      topArtistaRatio && {
        etiqueta: "Mayor min/repro (artista)",
        titulo: topArtistaRatio.nombre,
        sub: `${topArtistaRatio.repros.toLocaleString("es-ES")} repros · ${topArtistaRatio.minutos.toLocaleString("es-ES")} min`,
        stat: `${topArtistaRatio.ratio.toFixed(2)} min/repr.`
      }
    ].filter(Boolean);

    cont.innerHTML = tarjetas
      .map(
        (t) => `
          <div class="highlight-card">
            <span class="highlight-label">${t.etiqueta}</span>
            <span class="highlight-main">${t.titulo}</span>
            ${t.sub ? `<span class="highlight-sub">${t.sub}</span>` : ""}
            <span class="highlight-stat">${t.stat}</span>
          </div>
        `
      )
      .join("");
  }

  function aplicarFiltroTabla(tipo) {
    const esCanciones = tipo === "canciones";
    const tbody = document.getElementById(esCanciones ? "cuerpo-canciones" : "cuerpo-artistas");
    const contador = document.getElementById(esCanciones ? "contador-canciones" : "contador-artistas");
    const btnLimpiar = document.getElementById(esCanciones ? "limpiar-canciones" : "limpiar-artistas");
    if (!tbody) return;

    const termino = estadoFiltros[tipo].trim().toLowerCase();
    const filas = Array.from(tbody.querySelectorAll("tr"));
    let visibles = 0;

    filas.forEach((tr) => {
      const textoFila = tr.textContent.toLowerCase();
      const coincide = !termino || textoFila.includes(termino);
      tr.style.display = coincide ? "" : "none";
      if (coincide) visibles += 1;
    });

    if (btnLimpiar) {
      btnLimpiar.hidden = !termino;
    }

    if (contador) {
      contador.textContent = termino
        ? `Mostrando ${visibles} de ${filas.length}`
        : `${filas.length} resultados`;
    }
  }

  ["canciones", "artistas"].forEach((tipo) => {
    const caja = document.querySelector(`.chart-box[data-chart-target="${tipo}"]`);
    if (!caja) return;

    const pestanas = caja.querySelectorAll(".chart-tab[data-metric]");
    pestanas.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nuevaMetrica = btn.getAttribute("data-metric");
        if (!nuevaMetrica) return;

        estadoGraficos[tipo].metrica = nuevaMetrica;
        pestanas.forEach((p) => p.classList.toggle("is-active", p === btn));
        renderizarGrafico(tipo);
      });
    });
  });

  const botonesPeriodo = [
    ["btn-4sem", "4sem"],
    ["btn-6meses", "6meses"],
    ["btn-6mes", "6meses"],
    ["btn-2026", "2026"],
    ["btn-siempre", "siempre"]
  ];

  botonesPeriodo.forEach(([idBtn, pista]) => {
    const btn = document.getElementById(idBtn);
    if (btn) {
      [
    ["canciones", "filtro-canciones", "limpiar-canciones"],
    ["artistas", "filtro-artistas", "limpiar-artistas"]
  ].forEach(([tipo, idInput, idBtnLimpiar]) => {
    const input = document.getElementById(idInput);
    const btnLimpiar = document.getElementById(idBtnLimpiar);

    if (input) {
      input.addEventListener("input", () => {
        estadoFiltros[tipo] = input.value;
        aplicarFiltroTabla(tipo);
      });
    }

    if (btnLimpiar && input) {
      btnLimpiar.addEventListener("click", () => {
        input.value = "";
        estadoFiltros[tipo] = "";
        aplicarFiltroTabla(tipo);
        input.focus();
      });
    }
  });
      btn.addEventListener("click", () => aplicarPeriodo(pista));
    }
  });

  const btnCopiar = document.getElementById("btn-copiar-resumen");
  const estadoCopia = document.getElementById("estado-copia");
  if (btnCopiar) {
    btnCopiar.addEventListener("click", async () => {
      const bloque = datos[periodoActual];
      if (!bloque) return;
      const etiqueta = bloque.etiqueta || periodoActual;
      const r = bloque.resumen || {};
      const texto = [
        `${etiqueta} — Resumen General`,
        r.reproducciones !== undefined ? `Reproducciones: ${r.reproducciones}` : null,
        r.minutos !== undefined ? `Minutos reproducidos: ${r.minutos}` : null,
        r.horas !== undefined ? `Horas reproducidas: ${r.horas}` : null
      ]
        .filter(Boolean)
        .join("\n");

      try {
        await navigator.clipboard.writeText(texto);
        if (estadoCopia) estadoCopia.textContent = "Resumen copiado";
      } catch {
        if (estadoCopia) estadoCopia.textContent = "No se pudo copiar";
      }
    });
  }

  const btnTop = document.getElementById("btn-subir-arriba");
  if (btnTop) {
    window.addEventListener(
      "scroll",
      () => {
        btnTop.classList.toggle("is-visible", window.scrollY > 320);
      },
      { passive: true }
    );

    btnTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  window.actualizarGraficos = actualizarGraficos;
  window.actualizarResumenPeriodo = actualizarResumenPeriodo;

  const iniciar = () => aplicarPeriodo("4sem");
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();