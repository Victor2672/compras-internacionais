// Compras internacionais: interface. Os valores digitados ficam no navegador. A única chamada de rede busca a COTAÇÃO do dia na
// AwesomeAPI e leva só o código da moeda (ex.: USD). Se a cotação falhar, a pessoa digita a dela. A conta fica em
// compras-internacionais-calculo.js (puro, testado em Node). Tudo entra na página por textContent (nunca HTML).
(function () {
  "use strict";

  const { lerNumero, brl, pct } = window.NumerosBR;
  const motor = window.ComprasInternacionais;
  const $ = (id) => document.getElementById(id);
  const el = (tag, classe, texto) => {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto !== undefined) n.textContent = texto;
    return n;
  };

  const MOEDAS = { USD: "dólar", EUR: "euro", GBP: "libra", CNY: "yuan" };
  let cotacaoManual = false;

  const MENSAGENS = {
    preco_invalido: "Informe o preço do produto na moeda da loja (um número maior que zero).",
    frete_invalido: "O frete precisa ser um número igual ou maior que zero.",
    cotacao_invalida: "Informe a cotação: quantos reais vale 1 unidade da moeda (ex.: 5,46).",
    preco_nacional_invalido: "O preço no Brasil precisa ser um valor maior que zero (ou deixe o campo em branco).",
  };
  const NOMES_PERCENTUAL = { imposto: "imposto e taxas", iof: "IOF", spread: "diferença da cotação do cartão" };

  const opcional = (id) => {
    const texto = $(id).value.trim();
    return texto === "" ? undefined : lerNumero(texto);
  };
  const virgula = (n, casas) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

  function mostrarAviso(texto) {
    const aviso = $("ciAviso");
    aviso.textContent = texto;
    aviso.hidden = !texto;
  }

  async function buscarCotacao(moeda) {
    const controle = new AbortController();
    const relogio = setTimeout(() => controle.abort(), 8000);
    try {
      const resposta = await fetch(`https://economia.awesomeapi.com.br/json/last/${moeda}-BRL`, { signal: controle.signal, headers: { Accept: "application/json" } });
      if (!resposta.ok) return null;
      const dados = await resposta.json();
      const item = dados && dados[`${moeda}BRL`];
      const valor = item ? Number(item.ask) : NaN;
      if (!Number.isFinite(valor) || valor <= 0) return null;
      const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(String(item.create_date || ""));
      return { valor, quando: m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : "" };
    } catch (e) {
      return null;
    } finally {
      clearTimeout(relogio);
    }
  }

  async function atualizarCotacao() {
    const moeda = $("ciMoeda").value;
    const status = $("ciCotacaoStatus");
    status.textContent = "Buscando a cotação do dia...";
    cotacaoManual = false;
    const r = await buscarCotacao(moeda);
    if ($("ciMoeda").value !== moeda || cotacaoManual) return; // a pessoa mudou de moeda ou digitou a dela enquanto buscava
    if (r) {
      $("ciCotacao").value = virgula(r.valor, 4);
      status.textContent = `Cotação comercial de venda do ${MOEDAS[moeda]}${r.quando ? ", de " + r.quando : ""} (AwesomeAPI). O seu cartão pode usar outra: ajuste abaixo.`;
    } else {
      status.textContent = "Não consegui buscar a cotação agora. Digite a cotação do dia no campo ao lado.";
    }
  }

  function linha(rotulo, valor, destaque) {
    const li = el("li", "cc-linha");
    li.appendChild(el("span", "", rotulo));
    li.appendChild(el("strong", destaque ? "ci-destaque" : "", valor));
    return li;
  }

  function calcular() {
    mostrarAviso("");
    const moeda = $("ciMoeda").value;
    const entrada = {
      preco: lerNumero($("ciPreco").value),
      frete: opcional("ciFrete"),
      cotacao: lerNumero($("ciCotacao").value),
      spread: opcional("ciSpread"),
      iof: opcional("ciIof"),
      imposto: opcional("ciImposto"),
      precoNacional: opcional("ciNacional"),
    };
    const r = motor.calcular(entrada);
    if (r.erro) {
      $("ciResultado").hidden = true;
      mostrarAviso(r.erro === "percentual_invalido"
        ? `O percentual de ${NOMES_PERCENTUAL[r.campo]} está fora do limite. Use um número entre 0 e ${motor.LIMITES[r.campo]}.`
        : MENSAGENS[r.erro]);
      return;
    }

    $("ciTotal").textContent = brl(r.totalBrl);
    const lista = $("ciLinhas");
    lista.textContent = "";
    lista.appendChild(linha(`Produto (${virgula(entrada.preco, 2)} ${moeda})`, brl(r.produtoBrl)));
    if (r.freteBrl > 0) lista.appendChild(linha(`Frete (${virgula(entrada.frete, 2)} ${moeda})`, brl(r.freteBrl)));
    if (r.diferencaCotacaoBrl > 0) lista.appendChild(linha(`Diferença da cotação do cartão (${virgula(entrada.spread, 2)}%)`, brl(r.diferencaCotacaoBrl)));
    if (r.iofBrl > 0) lista.appendChild(linha(`IOF (${virgula(entrada.iof, 2)}%)`, brl(r.iofBrl)));
    if (r.impostoBrl > 0) lista.appendChild(linha(`Imposto e taxas informados (${virgula(entrada.imposto, 2)}%)`, brl(r.impostoBrl)));
    lista.appendChild(linha("Total estimado em reais", brl(r.totalBrl), true));

    $("ciExtra").textContent = r.extraPct > 0
      ? `Você paga ${pct(r.extraPct)} a mais do que a conversão pura (${brl(r.puroBrl)}).`
      : "Sem impostos nem taxas informados, o total é só a conversão do preço. Preencha o que o checkout da loja mostrar.";

    const c = r.comparacao;
    const bloco = $("ciComparacao");
    if (c) {
      bloco.textContent = c.veredito === "importado_mais_barato"
        ? `Comprar lá fora sai ${brl(c.diferencaBrl)} (${pct(c.pct)}) mais barato que os ${brl(c.precoNacional)} do Brasil. Confira prazo, garantia e devolução antes de decidir.`
        : c.veredito === "importado_mais_caro"
          ? `Comprar lá fora sai ${brl(c.diferencaBrl)} (${pct(c.pct)}) mais caro que os ${brl(c.precoNacional)} do Brasil.`
          : `Praticamente o mesmo preço do Brasil (${brl(c.precoNacional)}): a diferença é de ${brl(c.diferencaBrl)}.`;
    }
    bloco.hidden = !c;
    $("ciResultado").hidden = false;
  }

  function wire() {
    if (!$("ciCalcular")) return;
    $("ciMoeda").addEventListener("change", atualizarCotacao);
    $("ciCotacao").addEventListener("input", () => {
      cotacaoManual = true;
      $("ciCotacaoStatus").textContent = "Cotação informada por você.";
    });
    $("ciCalcular").addEventListener("click", calcular);
    document.querySelectorAll("#ciForm input").forEach((campo) => {
      campo.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); calcular(); } });
    });
    // exemplo: "moeda|preço|frete|imposto|iof|preço no Brasil"
    document.querySelectorAll("[data-exemplo]").forEach((botao) => {
      botao.addEventListener("click", async () => {
        const [moeda, preco, frete, imposto, iof, nacional] = botao.dataset.exemplo.split("|");
        const mudou = $("ciMoeda").value !== moeda;
        $("ciMoeda").value = moeda;
        $("ciPreco").value = preco; $("ciFrete").value = frete; $("ciImposto").value = imposto; $("ciIof").value = iof; $("ciNacional").value = nacional;
        $("ciSpread").value = "";
        if (mudou) await atualizarCotacao();
        calcular();
      });
    });
    atualizarCotacao();
  }

  document.addEventListener("DOMContentLoaded", wire);
})();
