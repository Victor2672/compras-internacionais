// Compras internacionais: núcleo sem DOM e sem rede (testável em Node: compras-internacionais-calculo.test.js).
// Converte o preço de uma compra em moeda estrangeira para reais e soma o que a PESSOA informar (imposto, IOF, diferença da cotação
// do cartão). NENHUMA alíquota é embutida aqui: as regras de importação mudam (em 2026 mudaram) e o valor certo é o que o checkout
// da loja ou o app do cartão mostra. Opcionalmente compara com o preço do mesmo produto no Brasil.
(function (raiz) {
  "use strict";

  const r2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
  const numero = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

  const LIMITES = { preco: 10000000, cotacaoMax: 1000, imposto: 300, iof: 20, spread: 30 };
  const TOLERANCIA_PARECIDO = 2; // diferença de até 2% do preço nacional conta como "praticamente igual"

  // entrada: { preco, frete (opcional), cotacao (R$ por 1 unidade da moeda), imposto (%), iof (%), spread (%), precoNacional (R$, opcional) }
  // Todos já como número (a leitura de "1.234,56" fica na interface, em numeros-br.js).
  function calcular(e) {
    const preco = numero(e.preco);
    const cotacao = numero(e.cotacao);
    const frete = e.frete === undefined || e.frete === null ? 0 : numero(e.frete);
    const imposto = e.imposto === undefined || e.imposto === null ? 0 : numero(e.imposto);
    const iof = e.iof === undefined || e.iof === null ? 0 : numero(e.iof);
    const spread = e.spread === undefined || e.spread === null ? 0 : numero(e.spread);
    const nacional = e.precoNacional === undefined || e.precoNacional === null ? null : numero(e.precoNacional);

    if (preco === null || preco <= 0 || preco > LIMITES.preco) return { erro: "preco_invalido" };
    if (frete === null || frete < 0 || frete > LIMITES.preco) return { erro: "frete_invalido" };
    if (cotacao === null || cotacao <= 0 || cotacao > LIMITES.cotacaoMax) return { erro: "cotacao_invalida" };
    if (imposto === null || imposto < 0 || imposto > LIMITES.imposto) return { erro: "percentual_invalido", campo: "imposto" };
    if (iof === null || iof < 0 || iof > LIMITES.iof) return { erro: "percentual_invalido", campo: "iof" };
    if (spread === null || spread < 0 || spread > LIMITES.spread) return { erro: "percentual_invalido", campo: "spread" };
    if (e.precoNacional !== undefined && e.precoNacional !== null && (nacional === null || nacional <= 0 || nacional > LIMITES.preco)) return { erro: "preco_nacional_invalido" };

    const baseMoeda = preco + frete;
    const puroBrl = baseMoeda * cotacao; // conversão pura, na cotação informada
    const convertido = puroBrl * (1 + spread / 100); // com a diferença da cotação do cartão
    const iofBrl = (convertido * iof) / 100;
    const impostoBrl = (convertido * imposto) / 100;

    // As parcelas mostradas na tela precisam SOMAR o total ao centavo: o total é a soma das parcelas já arredondadas
    // (e não o arredondamento da soma exata, que pode diferir em 1 centavo do que a pessoa soma de cabeça).
    const puro = r2(puroBrl);
    const difCotacao = r2(convertido - puroBrl);
    const iofR = r2(iofBrl);
    const impostoR = r2(impostoBrl);
    const total = r2(puro + difCotacao + iofR + impostoR);

    const r = {
      produtoBrl: r2(preco * cotacao),
      freteBrl: r2(frete * cotacao),
      puroBrl: puro,
      diferencaCotacaoBrl: difCotacao,
      iofBrl: iofR,
      impostoBrl: impostoR,
      totalBrl: total,
      extraPct: puro > 0 ? r2((total / puro - 1) * 100) : 0,
      comparacao: null,
    };

    if (nacional !== null) {
      const diferenca = nacional - r.totalBrl; // positivo = importar sai mais barato
      const pct = (diferenca / nacional) * 100;
      const veredito = pct > TOLERANCIA_PARECIDO ? "importado_mais_barato" : pct < -TOLERANCIA_PARECIDO ? "importado_mais_caro" : "parecido";
      r.comparacao = { precoNacional: r2(nacional), diferencaBrl: r2(Math.abs(diferenca)), pct: r2(Math.abs(pct)), veredito };
    }
    return r;
  }

  const api = { LIMITES, TOLERANCIA_PARECIDO, calcular };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  raiz.ComprasInternacionais = api;
})(typeof window !== "undefined" ? window : globalThis);
