# Guia simples de uso — Importação de imagens da VTEX

Este guia explica como importar fotos de produtos da VTEX para o Google Cloud Storage e exportar o CSV com os links.

Sistema em produção: https://integracao-storage-mktplc.netlify.app

## Antes de começar

Tenha em mãos:

- a lista de SKUs que será processada;
- o nome da pasta correta do Storage;
- a confirmação de que esse lote ainda não foi importado nessa pasta.

> Atenção: o sistema está publicado sem login. Não compartilhe o endereço fora da equipe autorizada.

## Passo 1 — Escolher a pasta

1. Abra o sistema.
2. Na etapa **Defina a pasta do bucket**, confira o campo **Pasta ativa**.
3. Se a pasta já existir, selecione-a na lista **Pastas encontradas**.
4. Use **Nova pasta** e **Criar pasta** somente quando realmente precisar de uma nova organização.

Boa prática: confirme a pasta antes de importar. Mover ou apagar imagens depois exige uma operação manual no Storage.

## Passo 2 — Conferir a compressão

Deixe a configuração padrão:

- **Ativar compressão:** ligado;
- **Qualidade:** `90`;
- **Largura máxima:** `1000` px.

A altura é ajustada proporcionalmente. Só altere esses valores quando houver uma solicitação específica do marketplace ou da equipe responsável.

## Passo 3 — Colar os SKUs

1. Vá até **Importe as imagens da VTEX**.
2. Cole os SKUs no campo **SKUs**.
3. Use um SKU por linha para facilitar a conferência.
4. Clique em **Importar fotos da VTEX** uma única vez.
5. Aguarde a conclusão sem atualizar ou fechar a página.

O sistema também aceita SKUs separados por espaço, vírgula, ponto e vírgula ou tabulação. SKUs repetidos dentro da mesma lista são removidos automaticamente.

Não existe um limite artificial configurado. A interface divide automaticamente a lista em lotes internos de até **3 SKUs por requisição**, evitando o limite de tempo da Netlify. Para facilitar a conferência operacional, cole no máximo **100 SKUs por execução**.

## Passo 4 — Conferir o resultado

Depois da importação:

1. Leia a área **Mensagens** e confirme que a execução terminou.
2. Verifique se houve SKUs sem foto ou algum aviso.
3. Confira a quantidade de imagens encontrada.
4. Abra dois ou três links da tabela para validar as imagens.
5. Confira se o SKU e a ordem das fotos estão corretos.

Se a execução falhar parcialmente, anote os SKUs com problema e tente novamente somente esses SKUs. Evite repetir o lote inteiro.

## Passo 5 — Exportar o CSV

1. Vá até **Revise os links e exporte o CSV**.
2. Faça a conferência visual final.
3. Clique em **Exportar CSV**.
4. Salve o arquivo com uma identificação clara do lote e da data.

Exemplo de nome: `links-inverno26-2026-08-07.csv`.

## Boas práticas importantes

- Confirme a pasta ativa antes de cada lote.
- Mantenha a compressão em qualidade 90 e 1000 px.
- Cole no máximo 100 SKUs por execução; o sistema fará os lotes técnicos automaticamente.
- Não clique duas vezes no botão de importação.
- Não atualize nem feche a página durante o processamento.
- Não repita um lote concluído sem verificar o Storage: uma nova execução pode criar imagens duplicadas.
- Guarde o CSV junto da lista original de SKUs.
- Em caso de erro parcial, repita somente os SKUs que falharam.
- Não coloque chaves, tokens ou senhas em planilhas, mensagens ou arquivos de documentação.

## Solução rápida de problemas

### O botão de importar está desabilitado

Confirme se uma pasta está ativa e se existe pelo menos um SKU preenchido.

### O SKU não encontrou fotos

Confirme se o número é um SKU válido e se o produto possui arquivos cadastrados na VTEX.

### A importação demorou ou parou

Não reinicie imediatamente. Primeiro confira se as imagens apareceram na pasta. Depois divida os SKUs restantes em lotes menores.

### Apareceram imagens duplicadas

Pare novas importações nessa pasta e identifique qual lote foi repetido. Não faça exclusões em massa sem validar os nomes e a data dos arquivos.

## Checklist antes de encerrar

- [ ] Pasta correta selecionada.
- [ ] Compressão ativa em qualidade 90 e 1000 px.
- [ ] Execução concluída sem avisos pendentes.
- [ ] Amostra de links aberta e validada.
- [ ] Quantidade de imagens conferida.
- [ ] CSV exportado e salvo.
- [ ] SKUs com falha separados para uma nova tentativa.
