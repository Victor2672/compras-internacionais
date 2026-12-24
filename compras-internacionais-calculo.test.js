// Teste do núcleo de "Compras internacionais". Rodar: npm test
const assert = require("assert");
const C = require("./compras-internacionais-calculo.js");

let falhas = 0;
function caso(nome, fn) {
  try { fn(); console.log("ok:", nome); } catch (e) { falhas++; console.log("FALHOU:", nome, "-", e.message); }
}

caso("conversão pura: US$ 100 a R$ 5,00 = R$ 500,00, sem nada embutido", () => {
  const r = C.calcular({ preco: 100, cotacao: 5 });
  assert.strictEqual(r.puroBrl, 500);
  assert.strictEqual(r.totalBrl, 500);
  assert.strictEqual(r.extraPct, 0);
  assert.strictEqual(r.impostoBrl, 0);
  assert.strictEqual(r.iofBrl, 0);
  assert.strictEqual(r.diferencaCotacaoBrl, 0);
  assert.strictEqual(r.comparacao, null);
});

caso("nenhuma alíquota é embutida: sem informar percentuais o total é só a conversão", () => {
  for (const cot of [0.82, 5.4623, 7.359]) {
    const r = C.calcular({ preco: 37.9, frete: 4.5, cotacao: cot });
    assert.strictEqual(r.totalBrl, r.puroBrl);
    assert.strictEqual(r.extraPct, 0);
  }
});

caso("frete entra na base: (100 + 20) x 5 = R$ 600,00", () => {
  const r = C.calcular({ preco: 100, frete: 20, cotacao: 5 });
  assert.strictEqual(r.puroBrl, 600);
  assert.strictEqual(r.produtoBrl, 500);
  assert.strictEqual(r.freteBrl, 100);
});

caso("imposto de 20% sobre o convertido: R$ 500 vira R$ 600", () => {
  const r = C.calcular({ preco: 100, cotacao: 5, imposto: 20 });
  assert.strictEqual(r.impostoBrl, 100);
  assert.strictEqual(r.totalBrl, 600);
  assert.strictEqual(r.extraPct, 20);
});

caso("diferença da cotação do cartão (spread) e IOF incidem sobre o valor já convertido com o spread", () => {
  // 100 x 5 = 500; spread 4% -> 520; IOF 3,5% de 520 = 18,20; imposto 10% de 520 = 52; total = 590,20
  const r = C.calcular({ preco: 100, cotacao: 5, spread: 4, iof: 3.5, imposto: 10 });
  assert.strictEqual(r.puroBrl, 500);
  assert.strictEqual(r.diferencaCotacaoBrl, 20);
  assert.strictEqual(r.iofBrl, 18.2);
  assert.strictEqual(r.impostoBrl, 52);
  assert.strictEqual(r.totalBrl, 590.2);
  assert.strictEqual(r.extraPct, 18.04);
});

caso("arredondamento em centavos", () => {
  const r = C.calcular({ preco: 19.99, cotacao: 5.4629, iof: 3.5 });
  // 19,99 x 5,4629 = 109,2033... ; IOF 3,5% = 3,8221...
  assert.strictEqual(r.puroBrl, 109.2);
  assert.strictEqual(r.iofBrl, 3.82);
  assert.strictEqual(r.totalBrl, 113.02);
});

caso("as parcelas exibidas sempre somam o total ao centavo (vários cenários)", () => {
  let n = 0;
  for (const preco of [9.99, 19.99, 37.9, 123.45, 999.99]) {
    for (const cot of [0.82, 5.4629, 7.359]) {
      for (const [imposto, iof, spread] of [[0, 0, 0], [20, 3.5, 4], [17.33, 6.38, 2.5], [60, 0, 0]]) {
        const r = C.calcular({ preco, frete: 4.55, cotacao: cot, imposto, iof, spread });
        const soma = Math.round((r.puroBrl + r.diferencaCotacaoBrl + r.iofBrl + r.impostoBrl) * 100) / 100;
        assert.strictEqual(soma, r.totalBrl, JSON.stringify({ preco, cot, imposto, iof, spread }));
        n++;
      }
    }
  }
  assert.strictEqual(n, 60);
});

caso("comparação com o preço no Brasil: mais barato, mais caro e praticamente igual", () => {
  const barato = C.calcular({ preco: 100, cotacao: 5, imposto: 20, precoNacional: 800 }); // total 600
  assert.deepStrictEqual(barato.comparacao, { precoNacional: 800, diferencaBrl: 200, pct: 25, veredito: "importado_mais_barato" });
  const caro = C.calcular({ preco: 100, cotacao: 5, imposto: 20, precoNacional: 500 });
  assert.deepStrictEqual(caro.comparacao, { precoNacional: 500, diferencaBrl: 100, pct: 20, veredito: "importado_mais_caro" });
  const igual = C.calcular({ preco: 100, cotacao: 5, imposto: 20, precoNacional: 610 }); // 1,64%: dentro da tolerância de 2%
  assert.strictEqual(igual.comparacao.veredito, "parecido");
  const igual2 = C.calcular({ preco: 100, cotacao: 5, imposto: 20, precoNacional: 595 });
  assert.strictEqual(igual2.comparacao.veredito, "parecido");
});

caso("entradas inválidas são recusadas com o motivo certo", () => {
  assert.strictEqual(C.calcular({ preco: 0, cotacao: 5 }).erro, "preco_invalido");
  assert.strictEqual(C.calcular({ preco: -3, cotacao: 5 }).erro, "preco_invalido");
  assert.strictEqual(C.calcular({ preco: NaN, cotacao: 5 }).erro, "preco_invalido");
  assert.strictEqual(C.calcular({ preco: "100", cotacao: 5 }).erro, "preco_invalido"); // o núcleo só aceita número
  assert.strictEqual(C.calcular({ preco: 99999999, cotacao: 5 }).erro, "preco_invalido");
  assert.strictEqual(C.calcular({ preco: 10, cotacao: 0 }).erro, "cotacao_invalida");
  assert.strictEqual(C.calcular({ preco: 10, cotacao: 5000 }).erro, "cotacao_invalida");
  assert.strictEqual(C.calcular({ preco: 10, cotacao: Infinity }).erro, "cotacao_invalida");
  assert.strictEqual(C.calcular({ preco: 10, cotacao: 5, frete: -1 }).erro, "frete_invalido");
  assert.deepStrictEqual(C.calcular({ preco: 10, cotacao: 5, imposto: -1 }), { erro: "percentual_invalido", campo: "imposto" });
  assert.deepStrictEqual(C.calcular({ preco: 10, cotacao: 5, imposto: 301 }), { erro: "percentual_invalido", campo: "imposto" });
  assert.deepStrictEqual(C.calcular({ preco: 10, cotacao: 5, iof: 21 }), { erro: "percentual_invalido", campo: "iof" });
  assert.deepStrictEqual(C.calcular({ preco: 10, cotacao: 5, spread: 31 }), { erro: "percentual_invalido", campo: "spread" });
  assert.strictEqual(C.calcular({ preco: 10, cotacao: 5, precoNacional: 0 }).erro, "preco_nacional_invalido");
  assert.strictEqual(C.calcular({ preco: 10, cotacao: 5, precoNacional: NaN }).erro, "preco_nacional_invalido");
});

caso("campos opcionais ausentes (undefined ou null) valem zero", () => {
  const r = C.calcular({ preco: 10, cotacao: 5, frete: null, imposto: undefined, iof: null, spread: undefined, precoNacional: null });
  assert.strictEqual(r.totalBrl, 50);
  assert.strictEqual(r.comparacao, null);
});

if (falhas) { console.log(`\n${falhas} falha(s)`); process.exit(1); }
console.log("\ntudo certo");
