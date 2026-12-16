// Ferramentas do módulo Conexões: leitor de código, etiquetas, impressão e ESC/POS.
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";

// ── Leitor USB (funciona como teclado: digita o código bem rápido e termina com Enter) ──
// onCodigo(texto) é chamado quando chega uma sequência rápida terminada em Enter.
export function escutarLeitor(onCodigo, { intervaloMs = 60, minimo = 3 } = {}) {
  let buf = ""; let ultimo = 0;
  const handler = (e) => {
    const alvo = e.target;
    const emCampo = alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.isContentEditable);
    const agora = Date.now();
    if (agora - ultimo > intervaloMs) buf = "";      // pausa longa = digitação humana, recomeça
    ultimo = agora;
    if (e.key === "Enter") {
      if (buf.length >= minimo) { if (!emCampo) e.preventDefault(); onCodigo(buf); }
      buf = ""; return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) buf += e.key;
  };
  window.addEventListener("keydown", handler, true);
  return () => window.removeEventListener("keydown", handler, true);
}

// ── Etiquetas ──────────────────────────────────────────────────────────────
const ehEAN13 = (c) => /^\d{13}$/.test(c) && ((10 - ([...c].slice(0, 12).reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0) % 10)) % 10) === Number(c[12]);

export function svgCodigoBarras(codigo) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  JsBarcode(el, String(codigo), { format: ehEAN13(String(codigo)) ? "EAN13" : "CODE128", displayValue: true, fontSize: 14, height: 46, margin: 2, width: 1.6 });
  return el.outerHTML;
}

export function qrDataUrl(texto) {
  return QRCode.toDataURL(String(texto), { margin: 1, width: 220, errorCorrectionLevel: "M" });
}

export const TAMANHOS_ETIQUETA = [
  { id: "40x25", rotulo: "40 × 25 mm", w: 40, h: 25 },
  { id: "50x30", rotulo: "50 × 30 mm", w: 50, h: 30 },
  { id: "60x40", rotulo: "60 × 40 mm", w: 60, h: 40 },
  { id: "100x50", rotulo: "100 × 50 mm", w: 100, h: 50 },
];

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const brl = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// itens: [{nome, preco, codigo, copias}]  tipo: "barras" | "qr"
export async function htmlEtiquetas(itens, { tipo, tamanho, mostrarPreco }) {
  const t = TAMANHOS_ETIQUETA.find(x => x.id === tamanho) || TAMANHOS_ETIQUETA[1];
  const paginas = [];
  for (const it of itens) {
    const grafico = tipo === "qr" ? `<img src="${await qrDataUrl(it.codigo)}" style="height:${t.h * 0.55}mm;width:auto"/>` : `<div style="width:${t.w - 6}mm">${svgCodigoBarras(it.codigo).replace("<svg", '<svg style="width:100%;height:auto"')}</div>`;
    const bloco = `<div class="et"><div class="nome">${esc(it.nome)}</div>${grafico}${tipo === "qr" ? `<div class="cod">${esc(it.codigo)}</div>` : ""}${mostrarPreco ? `<div class="preco">${brl(it.preco)}</div>` : ""}</div>`;
    for (let i = 0; i < Math.max(1, it.copias || 1); i++) paginas.push(bloco);
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: ${t.w}mm ${t.h}mm; margin: 0 }
    * { box-sizing: border-box } body { margin: 0; font-family: Arial, sans-serif }
    .et { width: ${t.w}mm; height: ${t.h}mm; padding: 1.5mm 2mm; display: flex; flex-direction: column; align-items: center; justify-content: center; page-break-after: always; overflow: hidden; text-align: center }
    .nome { font-size: ${t.h < 30 ? 7 : 9}pt; font-weight: 700; line-height: 1.1; max-height: ${t.h * 0.28}mm; overflow: hidden }
    .cod { font-size: 7pt; font-family: monospace } .preco { font-size: ${t.h < 30 ? 9 : 12}pt; font-weight: 800 }
  </style></head><body>${paginas.join("")}</body></html>`;
}

// ── Imprimir um HTML pela impressora do sistema (qualquer uma instalada no Windows) ──
export function imprimirHtml(html) {
  return new Promise((resolve) => {
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(f);
    const d = f.contentWindow.document;
    d.open(); d.write(html); d.close();
    const imprimir = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } finally { setTimeout(() => { f.remove(); resolve(); }, 1500); } };
    if (f.contentWindow.document.readyState === "complete") setTimeout(imprimir, 250); else f.onload = () => setTimeout(imprimir, 250);
  });
}

// ── Cupom (recibo) do pedido ───────────────────────────────────────────────
export function linhasCupom({ empresa, pedido, itens }, colunas = 48) {
  const L = [];
  const centro = (s) => { s = String(s).slice(0, colunas); return " ".repeat(Math.max(0, Math.floor((colunas - s.length) / 2))) + s; };
  const dupla = (a, b) => { a = String(a); b = String(b); const sobra = colunas - b.length - 1; return (a.length > sobra ? a.slice(0, sobra) : a.padEnd(sobra)) + " " + b; };
  const traco = "-".repeat(colunas);
  L.push(centro(empresa || "Minha Empresa"), centro("CUPOM NAO FISCAL"), traco);
  L.push(dupla(`Pedido #${pedido.id}`, new Date(pedido.created_at).toLocaleString("pt-BR")));
  if (pedido.cliente) L.push(`Cliente: ${pedido.cliente}`.slice(0, colunas));
  L.push(traco);
  for (const it of itens) {
    L.push(String(it.nome).slice(0, colunas));
    L.push(dupla(`  ${it.quantidade} x ${brl(it.preco_unitario)}`, brl(it.quantidade * it.preco_unitario)));
  }
  L.push(traco, dupla("TOTAL", brl(pedido.total)), traco, centro("Obrigado pela preferencia!"), centro("Documento sem valor fiscal"));
  return L;
}

export function htmlCupom(dados, larguraMm = 80) {
  const cols = larguraMm === 58 ? 32 : 48;
  const texto = linhasCupom(dados, cols).map(esc).join("\n");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: ${larguraMm}mm auto; margin: 0 }
    body { margin: 0; padding: 3mm; width: ${larguraMm}mm; font-family: "Courier New", monospace; font-size: ${larguraMm === 58 ? 9 : 10}pt }
    pre { margin: 0; white-space: pre-wrap; font: inherit }
  </style></head><body><pre>${texto}</pre></body></html>`;
}

// ── ESC/POS direto pela porta serial (impressoras térmicas USB-serial/Bluetooth/COM) ──
const semAcento = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e\n]/g, "?");
export function bytesEscPos(linhas) {
  const enc = new TextEncoder();
  const partes = [Uint8Array.of(0x1b, 0x40)];                       // inicializa
  for (const l of linhas) partes.push(enc.encode(semAcento(l) + "\n"));
  partes.push(Uint8Array.of(0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00)); // avança e corta
  const total = partes.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total); let o = 0;
  for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}

export const temSerial = () => typeof navigator !== "undefined" && "serial" in navigator;

let _porta = null;
export async function conectarSerial(baudRate = 9600) {
  if (!temSerial()) throw new Error("Este navegador não permite conexão serial. Use o Chrome, Edge ou Opera no computador.");
  _porta = await navigator.serial.requestPort();
  await _porta.open({ baudRate });
  return _porta;
}
export async function enviarSerial(bytes) {
  if (!_porta) throw new Error("Conecte a impressora primeiro.");
  const w = _porta.writable.getWriter();
  try { await w.write(bytes); } finally { w.releaseLock(); }
}
export async function desconectarSerial() { try { await _porta?.close(); } catch { /* já fechada */ } _porta = null; }
export const serialConectada = () => !!_porta;
