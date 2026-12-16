import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import api from "../api";
import {
  escutarLeitor, htmlEtiquetas, imprimirHtml, htmlCupom, linhasCupom, bytesEscPos, TAMANHOS_ETIQUETA,
  temSerial, conectarSerial, enviarSerial, desconectarSerial, serialConectada,
} from "../lib/conexoes";

const brl = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const msgErro = (e, padrao) => e?.response?.data?.error || e?.message || padrao;

const TIPOS = {
  leitor_usb: "Leitor de código de barras (USB)", camera: "Câmera (leitura de código/QR)",
  impressora_cupom: "Impressora de cupom/nota (térmica)", impressora_etiqueta: "Impressora de etiquetas", scanner_documento: "Scanner de documentos",
};

function bip() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination);
    o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 110);
  } catch { /* sem áudio */ }
}

// ═════════════════════════════ LEITOR ═════════════════════════════
function Leitor({ estilos }) {
  const { cor, card, input, btn, btnGhost } = estilos;
  const [atual, setAtual] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [manual, setManual] = useState("");
  const [camera, setCamera] = useState(false);
  const [erro, setErro] = useState("");
  const [produtos, setProdutos] = useState([]);
  const [vincular, setVincular] = useState("");
  const [aviso, setAviso] = useState("");
  const videoRef = useRef(null);
  const ultimoRef = useRef({ cod: "", t: 0 });

  const processar = useCallback(async (codigo) => {
    const c = String(codigo).trim();
    if (!c) return;
    const agora = Date.now();
    if (ultimoRef.current.cod === c && agora - ultimoRef.current.t < 2000) return; // evita ler o mesmo código 2x seguidas
    ultimoRef.current = { cod: c, t: agora };
    setErro(""); setAviso(""); setVincular("");
    try {
      const { data } = await api.get("/conexoes/codigo", { params: { codigo: c } });
      bip();
      setAtual(data);
      setHistorico(h => [{ codigo: c, achou: data.encontrado, nome: data.produtos[0]?.nome, hora: new Date() }, ...h].slice(0, 15));
    } catch (e) { setErro(msgErro(e, "Não consegui consultar o código.")); }
  }, []);

  useEffect(() => escutarLeitor(processar), [processar]);

  useEffect(() => {
    api.get("/conexoes/produtos").then(r => setProdutos(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!camera) return undefined;
    let controles = null; let cancelado = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("A câmera só funciona em localhost ou em endereço https.");
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const leitor = new BrowserMultiFormatReader();
        controles = await leitor.decodeFromVideoDevice(undefined, videoRef.current, (res) => { if (res && !cancelado) processar(res.getText()); });
      } catch (e) { setErro(e.name === "NotAllowedError" ? "Permissão da câmera negada. Libere no cadeado do navegador." : msgErro(e, "Não consegui abrir a câmera.")); setCamera(false); }
    })();
    return () => { cancelado = true; try { controles?.stop(); } catch { /* já parada */ } };
  }, [camera, processar]);

  const salvarVinculo = async () => {
    if (!vincular || !atual) return;
    try {
      await api.put(`/conexoes/produtos/${vincular}/codigo-barras`, { codigo_barras: atual.codigo });
      setAviso("Pronto: esse código agora pertence ao produto escolhido.");
      processar.call(null, atual.codigo + " ".repeat(0)); ultimoRef.current = { cod: "", t: 0 };
      const { data } = await api.get("/conexoes/codigo", { params: { codigo: atual.codigo } }); setAtual(data);
      api.get("/conexoes/produtos").then(r => setProdutos(r.data || [])).catch(() => {});
    } catch (e) { setErro(msgErro(e, "Não consegui salvar o código.")); }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
      <div style={card}>
        <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Ler um código</h3>
        <p style={{ margin: "0 0 14px", color: cor.textMuted, fontSize: 13 }}>
          Com um <b>leitor USB</b> conectado, é só apontar e ler: ele digita o código sozinho. Também dá para usar a câmera ou digitar.
        </p>
        <form onSubmit={e => { e.preventDefault(); processar(manual); setManual(""); }} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input style={input} value={manual} onChange={e => setManual(e.target.value)} placeholder="Digite ou leia o código (EAN, SKU...)" autoFocus />
          <button style={btn} type="submit">Buscar</button>
        </form>
        <button style={camera ? btn : btnGhost} onClick={() => setCamera(c => !c)}>{camera ? "⏹ Parar câmera" : "📷 Ler com a câmera"}</button>
        {camera && <video ref={videoRef} muted playsInline style={{ width: "100%", marginTop: 12, borderRadius: 10, background: "#000", maxHeight: 300 }} />}
        {erro && <p style={{ color: "#ef4444", fontSize: 13, marginTop: 12 }}>{erro}</p>}
      </div>

      <div style={card}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Resultado</h3>
        {!atual && <p style={{ color: cor.textMuted, fontSize: 13 }}>Nenhum código lido ainda.</p>}
        {atual && atual.chave_nota && (
          <p style={{ fontSize: 13, background: "#0ea5e922", padding: 10, borderRadius: 8 }}>
            🧾 Este código é a <b>chave de uma nota fiscal</b>. Para lançar os produtos, envie o <b>XML</b> ou a <b>foto</b> da nota na aba "Notas fiscais".
          </p>
        )}
        {atual && !atual.chave_nota && atual.encontrado && atual.produtos.map(p => (
          <div key={p.id} style={{ border: `1px solid ${cor.border}`, borderRadius: 10, padding: 12, marginBottom: 8 }}>
            <div style={{ fontWeight: 700 }}>{p.nome}</div>
            <div style={{ color: cor.textMuted, fontSize: 12, margin: "2px 0 8px" }}>SKU {p.sku}{p.codigo_barras ? ` · código ${p.codigo_barras}` : ""}{atual.por === "nome" ? " · achado pelo nome" : ""}</div>
            <div style={{ display: "flex", gap: 18, fontSize: 14 }}>
              <span>Preço <b>{brl(p.preco)}</b></span><span>Estoque <b>{p.estoque}</b></span>
            </div>
          </div>
        ))}
        {atual && !atual.chave_nota && !atual.encontrado && (
          <div>
            <p style={{ fontSize: 13 }}>Nenhum produto com o código <b>{atual.codigo}</b>.</p>
            <p style={{ fontSize: 12, color: cor.textMuted }}>Quer ligar esse código a um produto que já existe?</p>
            <div style={{ display: "flex", gap: 8 }}>
              <select style={input} value={vincular} onChange={e => setVincular(e.target.value)}>
                <option value="">Escolha o produto…</option>
                {produtos.map(p => <option key={p.id} value={p.id}>{p.nome} ({p.sku})</option>)}
              </select>
              <button style={btn} disabled={!vincular} onClick={salvarVinculo}>Ligar</button>
            </div>
          </div>
        )}
        {aviso && <p style={{ color: "#10b981", fontSize: 13 }}>{aviso}</p>}
        {historico.length > 0 && (
          <>
            <h4 style={{ margin: "18px 0 8px", fontSize: 13, color: cor.textMuted }}>Últimas leituras</h4>
            {historico.map((h, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", borderTop: `1px solid ${cor.border}` }}>
                <span>{h.achou ? "✅" : "❔"} {h.nome || h.codigo}</span><span style={{ color: cor.textMuted }}>{h.hora.toLocaleTimeString("pt-BR")}</span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

// ═════════════════════════════ ETIQUETAS ═════════════════════════════
function Etiquetas({ estilos }) {
  const { cor, card, input, btn, btnGhost } = estilos;
  const [produtos, setProdutos] = useState([]);
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState({});            // id -> cópias
  const [tipo, setTipo] = useState("barras");
  const [tamanho, setTamanho] = useState("50x30");
  const [mostrarPreco, setMostrarPreco] = useState(true);
  const [previa, setPrevia] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => { api.get("/conexoes/produtos").then(r => setProdutos(r.data || [])).catch(e => setErro(msgErro(e, "Não consegui carregar os produtos."))); }, []);
  const filtrados = useMemo(() => produtos.filter(p => `${p.nome} ${p.sku} ${p.codigo_barras || ""}`.toLowerCase().includes(busca.toLowerCase())), [produtos, busca]);
  const escolhidos = produtos.filter(p => sel[p.id]).map(p => ({ nome: p.nome, preco: p.preco, codigo: p.codigo_barras || p.sku, copias: sel[p.id] }));

  const montar = () => htmlEtiquetas(escolhidos, { tipo, tamanho, mostrarPreco });
  const visualizar = async () => { setErro(""); try { setPrevia(await montar()); } catch (e) { setErro(msgErro(e, "Não consegui gerar a etiqueta (código inválido para esse formato).")); } };
  const imprimir = async () => { setErro(""); try { await imprimirHtml(await montar()); } catch (e) { setErro(msgErro(e, "Não consegui imprimir.")); } };
  const t = TAMANHOS_ETIQUETA.find(x => x.id === tamanho);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
      <div style={card}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>1. Escolha os produtos</h3>
        <input style={{ ...input, marginBottom: 10 }} placeholder="Buscar por nome, SKU ou código…" value={busca} onChange={e => setBusca(e.target.value)} />
        <div style={{ maxHeight: 340, overflowY: "auto", border: `1px solid ${cor.border}`, borderRadius: 8 }}>
          {filtrados.map(p => (
            <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderBottom: `1px solid ${cor.border}`, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={!!sel[p.id]} onChange={e => setSel(s => { const n = { ...s }; if (e.target.checked) n[p.id] = 1; else delete n[p.id]; return n; })} />
              <span style={{ flex: 1 }}>{p.nome}<br /><span style={{ color: cor.textMuted, fontSize: 11 }}>{p.codigo_barras ? `código ${p.codigo_barras}` : `sem código de barras — usa o SKU ${p.sku}`}</span></span>
              {sel[p.id] ? <input type="number" min="1" max="500" value={sel[p.id]} onClick={e => e.preventDefault()} onChange={e => setSel(s => ({ ...s, [p.id]: Math.max(1, Math.min(500, Number(e.target.value) || 1)) }))} style={{ ...input, width: 64, padding: "4px 6px" }} title="Cópias" /> : null}
            </label>
          ))}
          {!filtrados.length && <p style={{ padding: 12, color: cor.textMuted, fontSize: 13 }}>Nenhum produto.</p>}
        </div>
      </div>
      <div style={card}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>2. Formato</h3>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <button style={tipo === "barras" ? btn : btnGhost} onClick={() => setTipo("barras")}>▮▯▮ Código de barras</button>
          <button style={tipo === "qr" ? btn : btnGhost} onClick={() => setTipo("qr")}>▣ QR code</button>
        </div>
        <select style={{ ...input, marginBottom: 10 }} value={tamanho} onChange={e => setTamanho(e.target.value)}>
          {TAMANHOS_ETIQUETA.map(x => <option key={x.id} value={x.id}>Etiqueta {x.rotulo}</option>)}
        </select>
        <label style={{ fontSize: 13, display: "flex", gap: 6, marginBottom: 14 }}><input type="checkbox" checked={mostrarPreco} onChange={e => setMostrarPreco(e.target.checked)} /> Mostrar o preço na etiqueta</label>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <button style={btnGhost} disabled={!escolhidos.length} onClick={visualizar}>👁 Visualizar</button>
          <button style={btn} disabled={!escolhidos.length} onClick={imprimir}>🖨 Imprimir {escolhidos.reduce((s, e) => s + e.copias, 0) || ""} etiqueta(s)</button>
        </div>
        {erro && <p style={{ color: "#ef4444", fontSize: 13 }}>{erro}</p>}
        {previa && <iframe title="Prévia" srcDoc={previa} style={{ width: "100%", height: Math.max(180, (t?.h || 30) * 5), border: `1px dashed ${cor.border}`, borderRadius: 8, background: "#fff" }} />}
        <p style={{ fontSize: 11, color: cor.textMuted, marginTop: 10 }}>Na janela de impressão, escolha a impressora de etiquetas e deixe o tamanho do papel igual ao da etiqueta.</p>
      </div>
    </div>
  );
}

// ═════════════════════════════ IMPRESSORAS ═════════════════════════════
function Impressoras({ estilos }) {
  const { cor, card, input, btn, btnGhost } = estilos;
  const [aparelhos, setAparelhos] = useState([]);
  const [form, setForm] = useState({ nome: "", tipo: "impressora_cupom", largura: "80" });
  const [pedidos, setPedidos] = useState([]);
  const [pedidoId, setPedidoId] = useState("");
  const [cupom, setCupom] = useState(null);
  const [largura, setLargura] = useState(80);
  const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");
  const [serial, setSerial] = useState(serialConectada());

  const carregar = () => api.get("/conexoes/dispositivos").then(r => setAparelhos(r.data || [])).catch(() => {});
  useEffect(() => { carregar(); api.get("/conexoes/pedidos").then(r => setPedidos(r.data || [])).catch(() => {}); }, []);
  useEffect(() => {
    setCupom(null);
    if (pedidoId) api.get(`/conexoes/pedidos/${pedidoId}/cupom`).then(r => setCupom(r.data)).catch(e => setErro(msgErro(e, "Não consegui carregar o pedido.")));
  }, [pedidoId]);

  const cadastrar = async (e) => {
    e.preventDefault(); setErro(""); setMsg("");
    try { await api.post("/conexoes/dispositivos", { nome: form.nome, tipo: form.tipo, config: form.tipo.startsWith("impressora") ? { largura_mm: Number(form.largura) } : undefined }); setForm({ ...form, nome: "" }); carregar(); }
    catch (e2) { setErro(msgErro(e2, "Não consegui cadastrar.")); }
  };
  const remover = async (id) => { if (window.confirm("Remover este aparelho da lista?")) { await api.delete(`/conexoes/dispositivos/${id}`).catch(() => {}); carregar(); } };

  const imprimirSistema = async () => { setErro(""); try { await imprimirHtml(htmlCupom(cupom, largura)); } catch (e) { setErro(msgErro(e, "Não consegui imprimir.")); } };
  const ligarSerial = async () => { setErro(""); try { await conectarSerial(9600); setSerial(true); setMsg("Impressora conectada pela porta serial."); } catch (e) { setErro(e.name === "NotFoundError" ? "Nenhuma porta escolhida." : msgErro(e, "Não consegui conectar.")); } };
  const soltarSerial = async () => { await desconectarSerial(); setSerial(false); };
  const imprimirSerial = async (teste) => {
    setErro(""); setMsg("");
    try {
      const linhas = teste ? ["TESTE DE IMPRESSAO", "EcomFlow - Conexoes", "Acentuacao: sem acento", new Date().toLocaleString("pt-BR")] : linhasCupom(cupom, largura === 58 ? 32 : 48);
      await enviarSerial(bytesEscPos(linhas)); setMsg("Enviado para a impressora.");
    } catch (e) { setErro(msgErro(e, "Não consegui enviar para a impressora.")); }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
      <div style={card}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Meus aparelhos</h3>
        {aparelhos.length === 0 && <p style={{ color: cor.textMuted, fontSize: 13 }}>Nenhum aparelho cadastrado. O cadastro serve para a equipe saber o que a empresa usa.</p>}
        {aparelhos.map(a => (
          <div key={a.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderTop: `1px solid ${cor.border}`, fontSize: 13 }}>
            <span><b>{a.nome}</b><br /><span style={{ color: cor.textMuted, fontSize: 11 }}>{TIPOS[a.tipo]}{a.config?.largura_mm ? ` · papel ${a.config.largura_mm} mm` : ""}</span></span>
            <button style={btnGhost} onClick={() => remover(a.id)}>Remover</button>
          </div>
        ))}
        <form onSubmit={cadastrar} style={{ marginTop: 14, display: "grid", gap: 8 }}>
          <input style={input} required placeholder="Nome (ex.: Impressora do caixa)" value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} />
          <select style={input} value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          {form.tipo.startsWith("impressora") && <select style={input} value={form.largura} onChange={e => setForm({ ...form, largura: e.target.value })}><option value="58">Papel de 58 mm</option><option value="80">Papel de 80 mm</option></select>}
          <button style={btn} type="submit">+ Cadastrar aparelho</button>
        </form>
      </div>

      <div style={card}>
        <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Imprimir cupom do pedido</h3>
        <p style={{ margin: "0 0 12px", color: cor.textMuted, fontSize: 12 }}>É um comprovante <b>sem valor fiscal</b> (não substitui a nota fiscal).</p>
        <select style={{ ...input, marginBottom: 8 }} value={pedidoId} onChange={e => setPedidoId(e.target.value)}>
          <option value="">Escolha o pedido…</option>
          {pedidos.map(p => <option key={p.id} value={p.id}>#{p.id} · {p.cliente || "sem cliente"} · {brl(p.total)}</option>)}
        </select>
        <select style={{ ...input, marginBottom: 12 }} value={largura} onChange={e => setLargura(Number(e.target.value))}><option value={80}>Papel de 80 mm</option><option value={58}>Papel de 58 mm</option></select>
        {cupom && <pre style={{ background: "#fff", color: "#111", padding: 10, borderRadius: 8, fontSize: 11, overflowX: "auto", margin: "0 0 12px" }}>{linhasCupom(cupom, largura === 58 ? 32 : 48).join("\n")}</pre>}
        <button style={btn} disabled={!cupom} onClick={imprimirSistema}>🖨 Imprimir (impressora do Windows)</button>

        <h4 style={{ margin: "20px 0 6px", fontSize: 14 }}>Impressão direta (ESC/POS pela porta serial)</h4>
        {!temSerial() ? <p style={{ fontSize: 12, color: cor.textMuted }}>Este navegador não tem conexão serial. Use o Chrome, Edge ou Opera no computador, ou imprima pelo botão acima.</p> : (
          <>
            <p style={{ fontSize: 12, color: cor.textMuted, margin: "0 0 8px" }}>Para impressoras térmicas que aparecem como porta COM (USB serial ou Bluetooth). Impressoras instaladas normalmente no Windows usam o botão acima.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {!serial ? <button style={btnGhost} onClick={ligarSerial}>🔌 Conectar impressora</button> : <>
                <button style={btnGhost} onClick={() => imprimirSerial(true)}>Teste de impressão</button>
                <button style={btn} disabled={!cupom} onClick={() => imprimirSerial(false)}>Imprimir cupom</button>
                <button style={btnGhost} onClick={soltarSerial}>Desconectar</button>
              </>}
            </div>
          </>
        )}
        {msg && <p style={{ color: "#10b981", fontSize: 13 }}>{msg}</p>}
        {erro && <p style={{ color: "#ef4444", fontSize: 13 }}>{erro}</p>}
      </div>
    </div>
  );
}

// ═════════════════════════════ NOTAS FISCAIS ═════════════════════════════
function Notas({ estilos }) {
  const { cor, card, btn, btnGhost } = estilos;
  const [notas, setNotas] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");
  const [arrastando, setArrastando] = useState(false);
  const arqRef = useRef(null);
  const carregar = () => api.get("/conexoes/notas").then(r => setNotas(r.data || [])).catch(() => {});
  useEffect(() => { carregar(); }, []);

  const enviar = async (arq) => {
    if (!arq) return; setErro(""); setMsg(""); setEnviando(true);
    try {
      const fd = new FormData(); fd.append("arquivo", arq);
      await api.post("/assistente/chat/anexo", fd);
      window.dispatchEvent(new Event("aria:atualizar"));
      setMsg("Enviado! A Aria está lendo a nota. Quando terminar, aparece a bolinha vermelha no botão dela: abra o chat, confira a proposta e confirme com o PIN.");
      setTimeout(carregar, 4000);
    } catch (e) { setErro(msgErro(e, "Não consegui enviar o arquivo.")); }
    finally { setEnviando(false); }
  };

  const rotuloStatus = { pendente: "Aguardando o PIN", confirmada: "Lançada no estoque", negada: "Negada", expirada: "Expirada", erro: "Erro ao lançar" };
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={card}>
        <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Enviar nota fiscal para a Aria</h3>
        <p style={{ margin: "0 0 14px", color: cor.textMuted, fontSize: 13 }}>
          Tire uma <b>foto</b> da nota, ou envie o <b>XML</b> (leitura exata) ou um <b>PDF</b>. A Aria lê os produtos e as quantidades e prepara a inclusão no estoque. <b>Nada entra sem a sua confirmação com o PIN.</b>
        </p>
        <div onDragOver={e => { e.preventDefault(); setArrastando(true); }} onDragLeave={() => setArrastando(false)}
          onDrop={e => { e.preventDefault(); setArrastando(false); enviar(e.dataTransfer.files?.[0]); }}
          onClick={() => arqRef.current?.click()}
          style={{ border: `2px dashed ${arrastando ? "#38bdf8" : cor.border}`, borderRadius: 12, padding: 28, textAlign: "center", cursor: "pointer", fontSize: 14 }}>
          {enviando ? "Enviando…" : "📎 Clique aqui ou arraste a foto, o XML ou o PDF da nota"}
        </div>
        <input ref={arqRef} type="file" accept="image/*,.xml,.pdf,text/xml,application/pdf" capture="environment" style={{ display: "none" }} onChange={e => { enviar(e.target.files?.[0]); e.target.value = ""; }} />
        {msg && <p style={{ color: "#10b981", fontSize: 13, marginTop: 12 }}>{msg}</p>}
        {erro && <p style={{ color: "#ef4444", fontSize: 13, marginTop: 12 }}>{erro}</p>}
        <p style={{ fontSize: 11, color: cor.textMuted, marginTop: 12 }}>
          Dicas: foto reta, bem iluminada e sem sombra. Produtos novos entram com o preço de venda igual ao custo da nota (ajuste depois). A mesma nota não é lançada duas vezes.
        </p>
      </div>
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Notas lidas</h3><button style={btnGhost} onClick={carregar}>Atualizar</button>
        </div>
        {notas.length === 0 && <p style={{ color: cor.textMuted, fontSize: 13 }}>Nenhuma nota lida ainda.</p>}
        {notas.map(n => (
          <div key={n.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "9px 0", borderTop: `1px solid ${cor.border}`, fontSize: 13, flexWrap: "wrap" }}>
            <span><b>{n.fornecedor || n.arquivo_nome || "Nota"}</b>{n.numero ? ` · nº ${n.numero}` : ""}<br /><span style={{ color: cor.textMuted, fontSize: 11 }}>{n.origem.toUpperCase()} · {new Date(n.created_at).toLocaleString("pt-BR")}{n.total ? ` · ${brl(n.total)}` : ""}</span></span>
            <span style={{ color: n.status_proposta === "confirmada" ? "#10b981" : cor.textMuted, fontWeight: 600 }}>{rotuloStatus[n.status_proposta] || "—"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═════════════════════════════ PÁGINA ═════════════════════════════
const ABAS = [
  { id: "leitor", rotulo: "Leitor de código", icone: "📷" },
  { id: "etiquetas", rotulo: "Etiquetas", icone: "🏷️" },
  { id: "impressoras", rotulo: "Impressoras", icone: "🖨️" },
  { id: "notas", rotulo: "Notas fiscais", icone: "🧾" },
];

export default function Conexoes() {
  const { secao } = useParams();
  const navigate = useNavigate();
  const { cor } = useOutletContext();
  const estilos = useMemo(() => ({
    cor,
    card: { background: cor.card, border: `1px solid ${cor.border}`, borderRadius: 14, padding: 20, color: cor.text },
    input: { width: "100%", padding: "9px 12px", background: cor.bg, border: `1px solid ${cor.border}`, borderRadius: 8, color: cor.text, fontSize: 13, boxSizing: "border-box", outline: "none", fontFamily: "inherit" },
    btn: { background: "#0ea5e9", color: "#fff", border: "none", borderRadius: 8, padding: "9px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" },
    btnGhost: { background: "none", border: `1px solid ${cor.border}`, color: cor.text, borderRadius: 8, padding: "8px 12px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" },
  }), [cor]);
  const aba = ABAS.find(a => a.id === secao) ? secao : "leitor";

  return (
    <div style={{ padding: "32px 40px 60px", color: cor.text, fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif" }}>
      <h2 style={{ margin: "0 0 4px", fontSize: 24 }}>🔌 Conexões</h2>
      <p style={{ margin: "0 0 20px", color: cor.textMuted, fontSize: 14 }}>Leitor de código de barras e QR code, etiquetas, impressoras e leitura de nota fiscal por foto.</p>
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {ABAS.map(a => (
          <button key={a.id} onClick={() => navigate(`/conexoes/${a.id}`)} style={{
            padding: "9px 16px", borderRadius: 20, border: `1px solid ${aba === a.id ? "#0ea5e9" : cor.border}`,
            background: aba === a.id ? "#0ea5e920" : "none", color: cor.text, fontSize: 13, fontWeight: aba === a.id ? 700 : 500, cursor: "pointer", fontFamily: "inherit",
          }}>{a.icone} {a.rotulo}</button>
        ))}
      </div>
      {aba === "leitor" && <Leitor estilos={estilos} />}
      {aba === "etiquetas" && <Etiquetas estilos={estilos} />}
      {aba === "impressoras" && <Impressoras estilos={estilos} />}
      {aba === "notas" && <Notas estilos={estilos} />}
    </div>
  );
}
