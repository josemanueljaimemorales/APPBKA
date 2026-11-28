/* Padrón de atletas para el selector (Manu, 28-nov-2026): nivel y grupo de cada atleta salen de
 * modulos/gav-training/trabajo_gav.xlsx (Hoja1: NOMBRE, NIVEL, GRUPO, …). Aquí nunca van nombres de atletas.
 *   await BKA_PADRON.cargar()   → [{nombre, completo, normativos, nivel, grupo}] ([] si no se pudo leer)
 *   BKA_PADRON.ficha(nombre)    → la persona del padrón para un nombre del módulo (o null)
 *   BKA_PADRON.grupoDe(nombre)  → su grupo ('' si no se sabe)
 *   BKA_PADRON.nivelDe(nombre)  → su nivel ('' si no se sabe)
 * Emparejamiento simple, sin acentos ni mayúsculas: nombre igual (también sin espacios) al apodo, al de Normativos o
 * al completo; si no, que la primera palabra coincida con la de una sola persona del padrón.
 * Lee con ESGILA_XLSX (cliente/xlsx-reader.js) o, si no está, con SheetJS (XLSX). */
(function () {
  "use strict";
  const src = (document.currentScript && document.currentScript.src) || location.href;
  const URL_X = new URL("../modulos/gav-training/trabajo_gav.xlsx", src).href;
  const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  let lista = [], promesa = null;

  async function filas() {
    if (window.ESGILA_XLSX) return ESGILA_XLSX.read(URL_X);
    if (!window.XLSX) throw new Error("No hay lector de Excel.");
    const r = await fetch(URL_X, { cache: "no-cache" });
    if (!r.ok) throw new Error("No se encontró trabajo_gav.xlsx");
    const wb = XLSX.read(await r.arrayBuffer(), { type: "array" });
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
  }

  function cargar() {
    if (!promesa) promesa = filas().then(rows => {
      const h = (rows[0] || []).map(v => String(v ?? "").trim().toUpperCase());
      const col = {}; h.forEach((x, i) => { if (x) col[x] = i; });
      const cNorm = h.findIndex(x => x.includes("NORMATIVOS"));
      const val = (r, c) => String((c != null && c >= 0 ? r[c] : "") ?? "").trim();
      lista = rows.slice(1).map(r => {
        const nombre = val(r, col.NOMBRE);
        return { nombre, completo: val(r, col["NOMBRE COMPLETO"]) || nombre, normativos: val(r, cNorm) || nombre,
          nivel: val(r, col.NIVEL), grupo: val(r, col.GRUPO) };
      }).filter(p => p.nombre);
      return lista;
    }).catch(e => { console.warn("No se pudo leer trabajo_gav.xlsx para el selector de atletas:", e); lista = []; return lista; });
    return promesa;
  }

  const alias = p => [p.nombre, p.normativos, p.completo].map(norm).filter(Boolean);
  function ficha(nombre) {
    const n = norm(nombre);
    if (!n) return null;
    const sin = n.replace(/ /g, "");
    const exactos = lista.filter(p => alias(p).some(a => a === n || a.replace(/ /g, "") === sin));
    if (exactos.length === 1) return exactos[0];
    if (exactos.length > 1) return null;
    const w = n.split(" ")[0];
    const cand = lista.filter(p => alias(p).some(a => a.split(" ")[0] === w));
    return cand.length === 1 ? cand[0] : null;
  }
  const grupoDe = nombre => (ficha(nombre) || {}).grupo || "";
  const nivelDe = nombre => (ficha(nombre) || {}).nivel || "";

  window.BKA_PADRON = { cargar, ficha, grupoDe, nivelDe };
})();
