# Retiro RP

Painel para a recria de novilhas de corte em braquiária. Na primeira abertura, a demonstração mostra 15 fichas fictícias com peso atual de 320 kg por animal. Clique em **Começar meus registros** para limpar os registros de exemplo e cadastrar os dados da fazenda.

Na aba **Cotação de suplementos**, informe os preços por saco e ajuste o consumo de cada produto. Use **Salvar cotação e calculadora** para manter os valores informados.

A busca online consulta páginas de ofertas da AB Araújo e da Natural Kingdom para produtos integrados. Para ampliar a busca com Google Shopping Brasil, configure `SERPAPI_KEY` nas variáveis de ambiente do serviço no Render. Os detalhes técnicos dos fabricantes estão na seção **Fichas e catálogos oficiais**.

## Abrir no computador

Com Node.js 24 instalado, abra o terminal nesta pasta, execute `node server.js` e acesse [127.0.0.1:3001](http://127.0.0.1:3001/). O arquivo `data/registros.json` é criado no primeiro salvamento. O servidor local é acessível apenas neste computador.

No Windows em que o painel foi configurado, o atalho **Retiro RP** na área de trabalho inicia o servidor sob demanda e abre o navegador após verificar a resposta. A tarefa **Retiro RP - servidor local** tenta reiniciar o servidor se ele falhar. A inicialização com o Windows está desativada.

## Publicar no Render

1. Envie os arquivos do projeto a um repositório Git privado, sem incluir `data/` nem credenciais.
2. Crie um projeto no plano gratuito do Neon. No Render, abra **New → Blueprint** e conecte o repositório atualizado. O `render.yaml` usa o serviço gratuito e solicita `DATABASE_URL`. Cole nesse campo a string de conexão do Neon, incluindo SSL, e mantenha esse valor fora do repositório.
3. Quando o serviço estiver ativo, abra a URL HTTPS exibida no Render. Use o usuário `fazenda` e o valor de `APP_PASSWORD` na aba **Environment**. O Render gera essa senha na criação. Compartilhe o acesso apenas com quem pode ler e editar os registros.
4. Faça um lançamento de teste, recarregue a página e confirme a persistência. Exclua o lançamento ou limpe a demonstração após o teste.

Os registros online ficam no Postgres do Neon. A versão local continua usando `data/registros.json`. O serviço gratuito do Render pode demorar no primeiro acesso após um período sem uso. A rota `/health` é pública e fornece apenas o estado do serviço.

[Blueprints do Render](https://render.com/docs/blueprint-spec) · [Render gratuito](https://render.com/docs/free) · [Planos Neon](https://neon.com/pricing)

## Ler os indicadores

A aba **Gráficos e tabelas** reúne os indicadores, gráficos e tabelas do aplicativo. As seis exportações CSV são instantâneos dos registros, com o campo `demo` para identificar dados de exemplo.

No Power BI Desktop, importe os arquivos como Texto/CSV com delimitador ponto e vírgula, codificação UTF-8 e localidade Português (Brasil). Defina `id`, `tag` e referências como texto para preservar os brincos com zero à esquerda. Relacione `pesagens.animal` a `animais.id`, `animais.pasture` a `pastos.id` e `projecao.feed` a `suplementos.id`. Para atualizar o relatório externo, exporte novamente e substitua os CSVs usados pelo Power BI.

- **Lotação** calcula o peso vivo conhecido do pasto ÷ 450 kg ÷ hectares. O painel marca a lotação parcial quando há animais sem pesagem.
- **GMD** usa a primeira e a última pesagem de cada animal. Para o lote, divide a soma dos ganhos pela soma dos dias entre essas pesagens.
- **Consumo** converte g/cabeça/dia em kg/lote/dia. O custo do período registrado multiplica o consumo, o preço por kg, o número de cabeças e os dias corridos até hoje, contando início e fim.
- **Custos** acumulam suplementação registrada e despesas alimentares, operacionais e de aquisição até hoje. O custo por kg ganho usa o custo operacional com alimentação dividido pelo ganho acumulado medido. Como os custos são acumulados, lance os custos do mesmo período das pesagens para interpretar o indicador.
- **Comparação de suplementos** usa consumo, preço e GMD assumido por produto, aplicados ao lote atual pelo prazo da projeção. As quantidades de exemplo são entradas de simulação. Preencha as quantidades e o teor de proteína conforme o produto e o manejo real.
- **Venda** estima o peso futuro pelo peso médio atual mais GMD × dias. A receita usa o preço informado por kg vivo. O resultado deduz os custos acumulados, o suplemento futuro escolhido e outros custos futuros informados.
