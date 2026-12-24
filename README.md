# 🌎 Compras internacionais em reais

Converte uma compra em dólar, euro, libra ou yuan para reais, soma imposto e IOF e compara com o preço no Brasil.

**[Testar online](https://victorsa.com.br/projetos/compras-internacionais/)**

![Compra de US$ 30 convertida em reais e comparada com o preço no Brasil](tela.png)

## Decisões

- **A cotação vem de uma API pública**, a [AwesomeAPI](https://docs.awesomeapi.com.br/), com limite de 8 segundos. Se ela falhar, a pessoa digita a cotação e a ferramenta continua funcionando.
- **Só o código da moeda sai do navegador.** Os valores digitados não são enviados.
- **Nenhuma alíquota fica fixa no código.** As regras de importação mudam, então vale o percentual mostrado pela loja.
- **As parcelas somam o total exato.** O arredondamento é feito em cada parcela, para não sobrar um centavo.

## Como rodar

Baixe o repositório e abra o `index.html` no navegador. Não há dependências nem etapa de build.

## Testes

Precisa do Node.js 20 ou mais novo.

```bash
npm test
```

São 10 casos e não usam internet.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `compras-internacionais-calculo.js` | Cálculo e validação |
| `compras-internacionais.js` | Tela e busca da cotação |
| `numeros-br.js` | Lê e formata números como `1.234,56` |

## Limitações

- O cartão pode usar uma cotação diferente da comercial. Há um campo para informar essa diferença.
- O valor final é o que a loja e o cartão cobrarem.

Feito com apoio de IA na programação.
