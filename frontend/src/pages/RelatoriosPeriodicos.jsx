import { useEffect, useMemo, useState, useCallback } from "react";
import { useOutletContext, useParams, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api";

const TIPOS = [
  { id: "quinzenal", label: "Quinzenal" },
  { id: "mensal", label: "Mensal" },
  { id: "anual", label: "Anual" },
];
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const COR_SEV = { critico: "#ef4444", importante: "#f59e0b", atencao: "#3b82f6" };
const ROTULO_SEV = { critico: "Crítico", importante: "Importante", atencao: "Atenção" };
const ROTULO_RISCO = { alto: "Risco alto", medio: "Risco médio", baixo: "Risco baixo" };
const COR_RISCO = { alto: "#ef4444", medio: "#f59e0b", baixo: "#22c55e" };

const moeda = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (v) => (v === null || v === undefined ? "—" : `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`);
const dataBR = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Monta um HTML limpo (sem menu do painel) e abre a impressão: "Salvar como PDF" gera o arquivo.
function abrirParaPdf(d) {
  const f = d.financeiro, v = d.vendas;
  const linhas = (itens) => itens.filter(Boolean).join("");
  const kpi = (nome, valor) => `<div class="k"><span>${esc(nome)}</span><b>${esc(valor)}</b></div>`;
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(d.periodo.titulo)}</title>
<style>
 body{font-family:Arial,sans-serif;color:#111;margin:28px;font-size:13px}
 h1{font-size:22px;margin:0 0 4px} h2{font-size:15px;margin:22px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}
 .sub{color:#555;margin-bottom:14px}.risco{display:inline-block;padding:3px 10px;border-radius:12px;color:#fff;font-weight:700;font-size:12px}
 .grid{display:flex;flex-wrap:wrap;gap:10px}.k{border:1px solid #ddd;border-radius:8px;padding:8px 12px;min-width:150px}
 .k span{display:block;color:#666;font-size:11px}.k b{font-size:15px}
 table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #eee;padding:5px 6px;text-align:left}
 .al{border-left:4px solid;padding:6px 10px;margin:6px 0;background:#fafafa;page-break-inside:avoid}
 .rodape{margin-top:26px;color:#888;font-size:11px}
</style></head><body>
<h1>${esc(d.periodo.titulo)}</h1>
<div class="sub">${dataBR(d.periodo.inicio)} a ${dataBR(d.periodo.fim)} · gerado em ${new Date(d.gerado_em).toLocaleString("pt-BR")}
 · <span class="risco" style="background:${COR_RISCO[d.nivel_risco]}">${ROTULO_RISCO[d.nivel_risco]}</span></div>
<p>${esc(d.analise || d.resumo)}</p>
<h2>Alertas de risco (${d.alertas.length})</h2>
${d.alertas.length ? d.alertas.map((a) => `<div class="al" style="border-color:${COR_SEV[a.severidade]}"><b>[${ROTULO_SEV[a.severidade]}] ${esc(a.area)} — ${esc(a.titulo)}</b><br>${esc(a.detalhe)}<br><i>Ação sugerida: ${esc(a.acao_sugerida)}</i></div>`).join("") : "<p>Nenhum alerta identificado.</p>"}
<h2>Resumo</h2><div class="grid">${linhas([
    v && kpi("Pedidos", v.pedidos), v && kpi("Receita (sem cancelados)", moeda(v.receita_bruta)), v && kpi("Ticket médio", moeda(v.ticket_medio)),
    f && kpi("Receita total recebida", moeda(f.receita_total)), f && kpi("Despesas pagas", moeda(f.despesas_pagas)), f && kpi("Saldo", moeda(f.saldo)),
    f && kpi("A pagar em aberto", moeda(f.despesas_abertas)), f && kpi("A receber em aberto", moeda(f.receber_aberto)),
  ])}</div>
${d.top_produtos?.length ? `<h2>Produtos que mais venderam</h2><table><tr><th>Produto</th><th>Qtd</th><th>Receita</th><th>Estoque</th></tr>${d.top_produtos.map((p) => `<tr><td>${esc(p.nome)}</td><td>${p.quantidade}</td><td>${moeda(p.receita)}</td><td>${p.estoque}</td></tr>`).join("")}</table>` : ""}
${d.despesas_categorias?.length ? `<h2>Despesas por categoria</h2><table>${d.despesas_categorias.map((c) => `<tr><td>${esc(c.categoria)}</td><td>${moeda(c.total)}</td></tr>`).join("")}</table>` : ""}
${d.serie_mensal ? `<h2>Evolução mensal</h2><table><tr><th>Mês</th><th>Pedidos</th><th>Receita</th><th>Despesas pagas</th></tr>${d.serie_mensal.map((m) => `<tr><td>${MESES[m.mes - 1]}</td><td>${m.pedidos}</td><td>${moeda(m.receita)}</td><td>${moeda(m.despesas)}</td></tr>`).join("")}</table>` : ""}
<div class="rodape">Relatório gerado pelo EcomFlow. Números calculados a partir dos dados do sistema.</div>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}</${"script"}></body></html>`;
  const w = window.open("", "_blank");
  if (!w) { window.alert("O navegador bloqueou a janela. Permita pop-ups para baixar o PDF."); return; }
  w.document.open(); w.document.write(html); w.document.close();
}

function Kpi({ cor, card, nome, valor, sub }) {
  return (
    <div style={{ ...card, padding: 14, minWidth: 150, flex: "1 1 150px" }}>
      <div style={{ color: cor.textMuted, fontSize: 11.5 }}>{nome}</div>
      <div style={{ color: cor.text, fontSize: 19, fontWeight: 700 }}>{valor}</div>
      {sub && <div style={{ color: cor.textMuted, fontSize: 11.5 }}>{sub}</div>}
    </div>
  );
}

export default function RelatoriosPeriodicos() {
  const { cor } = useOutletContext();
  const { tipo: tipoUrl } = useParams();
  const tipo = TIPOS.some((t) => t.id === tipoUrl) ? tipoUrl : "mensal";
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const hoje = new Date();
  const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
  const ref = params.get("ref") || (tipo === "anual" ? String(hoje.getFullYear()) : mesAtual);
  const quinzena = params.get("quinzena") || (hoje.getDate() <= 15 ? "1" : "2");

  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async (comAnalise = false) => {
    setCarregando(true); setErro("");
    try {
      const { data } = await api.get(`/relatorios-periodicos/${tipo}`, { params: { ref, quinzena: tipo === "quinzenal" ? quinzena : undefined, analise: comAnalise ? 1 : undefined }, timeout: 330000 });
      setDados(data);
    } catch (e) {
      setDados(null);
      setErro(e.response?.data?.error || "Não foi possível gerar o relatório.");
    } finally { setCarregando(false); }
  }, [tipo, ref, quinzena]);

  useEffect(() => { carregar(false); }, [carregar]);

  const atualizar = (novo) => { const p = new URLSearchParams(params); Object.entries(novo).forEach(([k, v]) => p.set(k, v)); setParams(p, { replace: true }); };
  const trocarTipo = (id) => navigate(`/relatorios-periodicos/${id}`);

  const card = { background: cor.card, border: `1px solid ${cor.border}`, borderRadius: 14, padding: 18 };
  const input = { padding: "8px 10px", background: cor.bg, border: `1px solid ${cor.border}`, borderRadius: 8, color: cor.text, fontSize: 13, outline: "none" };
  const botao = (ativo) => ({ background: ativo ? cor.text : "none", color: ativo ? cor.bg : cor.textMuted, border: `1px solid ${cor.border}`, borderRadius: 8, padding: "7px 16px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" });
  const maxSerie = useMemo(() => Math.max(1, ...(dados?.serie_mensal || []).map((m) => Math.max(m.receita, m.despesas))), [dados]);

  const d = dados, f = d?.financeiro, v = d?.vendas;
  return (
    <div>
      <h1 style={{ color: cor.text, fontWeight: 700, marginBottom: 6 }}>Relatórios periódicos</h1>
      <p style={{ color: cor.textMuted, fontSize: 13, marginBottom: 16 }}>Quinzenal, mensal e anual, com comparação ao período anterior e alertas de risco. Você também pode pedir à Aria: "relatório mensal de novembro".</p>

      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        {TIPOS.map((t) => <button key={t.id} style={botao(tipo === t.id)} onClick={() => trocarTipo(t.id)}>{t.label}</button>)}
        <span style={{ width: 12 }} />
        {tipo !== "anual" && <input type="month" value={ref} onChange={(e) => e.target.value && atualizar({ ref: e.target.value })} style={input} />}
        {tipo === "anual" && <input type="number" min="2000" max="2100" value={ref} onChange={(e) => e.target.value && atualizar({ ref: e.target.value })} style={{ ...input, width: 90 }} />}
        {tipo === "quinzenal" && (
          <select value={quinzena} onChange={(e) => atualizar({ quinzena: e.target.value })} style={input}>
            <option value="1">1ª quinzena (1–15)</option><option value="2">2ª quinzena (16–fim)</option>
          </select>
        )}
        <span style={{ flex: 1 }} />
        <button style={botao(false)} disabled={!d || carregando} onClick={() => carregar(true)} title="Pede à Aria um texto de análise (pode levar alguns minutos no computador local)">Análise da Aria</button>
        <button style={botao(false)} disabled={!d} onClick={() => abrirParaPdf(d)}>Baixar PDF</button>
      </div>

      {carregando && <p style={{ color: cor.textMuted }}>Gerando relatório…</p>}
      {erro && <p style={{ color: "#ef4444" }}>{erro}</p>}

      {d && !carregando && (
        <>
          <div style={{ ...card, marginBottom: 14, borderColor: COR_RISCO[d.nivel_risco] }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <div style={{ color: cor.text, fontWeight: 700, fontSize: 16 }}>{d.periodo.titulo}</div>
              <span style={{ background: COR_RISCO[d.nivel_risco], color: "#fff", borderRadius: 12, padding: "3px 12px", fontSize: 12, fontWeight: 700 }}>{ROTULO_RISCO[d.nivel_risco]}</span>
            </div>
            <div style={{ color: cor.textMuted, fontSize: 12, margin: "4px 0 8px" }}>{dataBR(d.periodo.inicio)} a {dataBR(d.periodo.fim)}</div>
            <div style={{ color: cor.text, fontSize: 13.5, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{d.analise || d.resumo}</div>
          </div>

          <h3 style={{ color: cor.text, margin: "18px 0 8px" }}>Alertas de risco ({d.alertas.length})</h3>
          {d.alertas.length === 0 && <p style={{ color: cor.textMuted, fontSize: 13 }}>Nenhum alerta identificado com base nos dados disponíveis.</p>}
          {d.alertas.map((a, i) => (
            <div key={i} style={{ ...card, padding: 12, marginBottom: 8, borderLeft: `4px solid ${COR_SEV[a.severidade]}` }}>
              <div style={{ color: cor.text, fontWeight: 600, fontSize: 13.5 }}>
                <span style={{ color: COR_SEV[a.severidade] }}>{ROTULO_SEV[a.severidade]}</span> · {a.area} — {a.titulo}
              </div>
              <div style={{ color: cor.textMuted, fontSize: 12.5, marginTop: 2 }}>{a.detalhe}</div>
              <div style={{ color: cor.text, fontSize: 12.5, marginTop: 2 }}>Ação sugerida: {a.acao_sugerida}</div>
            </div>
          ))}

          <h3 style={{ color: cor.text, margin: "18px 0 8px" }}>Resumo</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {v && <Kpi cor={cor} card={card} nome="Pedidos" valor={v.pedidos} sub={`${pct(d.comparativo.pedidos_pct)} vs. anterior`} />}
            {v && <Kpi cor={cor} card={card} nome="Receita (sem cancelados)" valor={moeda(v.receita_bruta)} sub={`${pct(d.comparativo.receita_pct)} vs. anterior`} />}
            {v && <Kpi cor={cor} card={card} nome="Ticket médio" valor={moeda(v.ticket_medio)} />}
            {f && <Kpi cor={cor} card={card} nome="Receita recebida" valor={moeda(f.receita_total)} />}
            {f && <Kpi cor={cor} card={card} nome="Despesas pagas" valor={moeda(f.despesas_pagas)} sub={`${pct(d.comparativo.despesas_pct)} vs. anterior`} />}
            {f && <Kpi cor={cor} card={card} nome="Saldo" valor={moeda(f.saldo)} />}
            {f && <Kpi cor={cor} card={card} nome="A pagar em aberto" valor={moeda(f.despesas_abertas)} sub={f.pagar_vencido ? `${moeda(f.pagar_vencido)} vencido` : null} />}
            {f && <Kpi cor={cor} card={card} nome="A receber em aberto" valor={moeda(f.receber_aberto)} sub={f.receber_vencido ? `${moeda(f.receber_vencido)} vencido` : null} />}
            {d.estoque && <Kpi cor={cor} card={card} nome="Estoque" valor={`${d.estoque.zerados} zerado(s)`} sub={`${d.estoque.baixos} com estoque baixo`} />}
            {d.logistica && <Kpi cor={cor} card={card} nome="Envios" valor={d.logistica.envios} sub={`${d.logistica.atrasados} atrasado(s) · ${d.logistica.extraviados} extraviado(s)`} />}
            {d.sac && <Kpi cor={cor} card={card} nome="SAC" valor={d.sac.abertos_no_periodo} sub={`${d.sac.sem_resolver_ha_mais_de_3_dias} parado(s) há +3 dias`} />}
            {d.crm && <Kpi cor={cor} card={card} nome="CRM" valor={`${d.crm.ganhos} ganho(s)`} sub={`${d.crm.perdidos} perdido(s) · pipeline ${moeda(d.crm.pipeline_aberto)}`} />}
            {d.clientes && <Kpi cor={cor} card={card} nome="Clientes novos" valor={d.clientes.novos} />}
          </div>

          {d.serie_mensal && (
            <div style={{ ...card, marginTop: 16 }}>
              <div style={{ color: cor.text, fontWeight: 600, marginBottom: 10 }}>Evolução mensal (receita × despesas pagas)</div>
              <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 140 }}>
                {d.serie_mensal.map((m) => (
                  <div key={m.mes} style={{ flex: 1, textAlign: "center" }} title={`${MESES[m.mes - 1]}: receita ${moeda(m.receita)} · despesas ${moeda(m.despesas)}`}>
                    <div style={{ display: "flex", gap: 2, alignItems: "flex-end", height: 110, justifyContent: "center" }}>
                      <div style={{ width: "40%", background: "#22c55e", height: `${(m.receita / maxSerie) * 100}%`, minHeight: 2, borderRadius: 3 }} />
                      <div style={{ width: "40%", background: "#ef4444", height: `${(m.despesas / maxSerie) * 100}%`, minHeight: 2, borderRadius: 3 }} />
                    </div>
                    <div style={{ color: cor.textMuted, fontSize: 11 }}>{MESES[m.mes - 1]}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {d.top_produtos?.length > 0 && (
            <div style={{ ...card, marginTop: 16 }}>
              <div style={{ color: cor.text, fontWeight: 600, marginBottom: 8 }}>Produtos que mais venderam</div>
              <table style={{ width: "100%", borderCollapse: "collapse", color: cor.text, fontSize: 13 }}>
                <thead><tr style={{ color: cor.textMuted, textAlign: "left" }}><th>Produto</th><th>Qtd</th><th>Receita</th><th>Estoque</th></tr></thead>
                <tbody>{d.top_produtos.map((p) => (
                  <tr key={p.id} style={{ borderTop: `1px solid ${cor.border}` }}>
                    <td style={{ padding: "6px 0" }}>{p.nome}</td><td>{p.quantidade}</td><td>{moeda(p.receita)}</td>
                    <td style={{ color: p.estoque <= 10 ? "#ef4444" : cor.text }}>{p.estoque}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          )}

          {d.fechamento && (
            <div style={{ ...card, marginTop: 16 }}>
              <div style={{ color: cor.text, fontWeight: 600, marginBottom: 6 }}>Fechamento de caixa</div>
              <div style={{ color: cor.textMuted, fontSize: 13 }}>
                Fechados: {d.fechamento.fechados.length ? d.fechamento.fechados.join(", ") : "nenhum"}.{" "}
                {d.fechamento.sem_fechamento.length > 0 && <>Pendentes de fechamento: <b style={{ color: "#f59e0b" }}>{d.fechamento.sem_fechamento.join(", ")}</b>. Peça à Aria: "feche o caixa de {d.fechamento.sem_fechamento[0]}".</>}
              </div>
            </div>
          )}

          {d.indisponiveis?.length > 0 && <p style={{ color: cor.textMuted, fontSize: 12, marginTop: 14 }}>Seções indisponíveis neste sistema: {d.indisponiveis.join("; ")}</p>}
        </>
      )}
    </div>
  );
}
