# AngleTap • especificação de produto

Revisão de 03/12/2026. Público inicial: pessoas que já encontraram um post e querem participar da conversa. O resultado é um comentário curto que a pessoa reconhece como seu e pode editar no compositor nativo.

## Percurso

1. Abrir Citar ou Responder no X, ou Comentar em uma publicação do LinkedIn. O botão AngleTap aparece junto ao editor. Um atalho também abre o assistente.
2. Acionar o botão uma vez. Com o serviço configurado e o post identificado, receber três ideias com rótulos curtos. O texto que a pessoa já digitou serve de pista. O título do painel identifica a ação e o trecho de origem permite conferir o alvo.
3. Ler as alternativas. Para citar, escrever para os seguidores. Para responder, conversar com o autor. No automático, o idioma acompanha o post alvo, mesmo quando a interface, o rascunho ou o ditado usam outro idioma. Usar a marcação de idioma do texto quando disponível e delegar a detecção ao modelo nos demais casos. Para conteúdo misto ou visual sem pista suficiente, usar o idioma da interface. Oferecer português brasileiro, inglês e espanhol como substituições explícitas.
4. Para mudar de direção, escrever na caixa de orientação ou abrir o microfone, gravar e revisar a transcrição. Exemplo: “Na verdade, quero falar de quem assinou. Faz duas mais bem-humoradas.” O modo automático entende “me dá duas” na orientação. Também é possível escolher explicitamente uma, duas ou três sugestões para a nova rodada. Manter post, rascunho, idioma e opções anteriores até a chegada das novas.
5. Inserir a ideia na posição do cursor ou substituir apenas o trecho selecionado. Ao combinar ideias, separar as frases com espaço quando necessário. Se o rascunho contém texto e a posição se perdeu, pedir que a pessoa posicione o cursor. Desfazer a última inserção recupera o trecho substituído e preserva as ideias anteriores. Fechar e reabrir no mesmo editor preserva a rodada enquanto o editor existir. A publicação continua no botão da rede.

## O que as referências resolvem

Documentação pública consultada em 03/12/2026. Os comportamentos abaixo são descritos pelos fornecedores. A implementação do AngleTap é independente.

| Referência | Observação | Decisão para o AngleTap |
|---|---|---|
| [Reepl no X](https://help.reepl.io/extension/twitter-replies) | O menu junto ao editor usa a conversa visível e aceita orientação própria. Escreve o resultado diretamente no campo. | Botão junto ao editor e atalho. Prévia das três ideias antes de mexer no rascunho. |
| [Linx](https://github.com/adityasaini007/Linx) | Pista inicial opcional, quatro sugestões, imagens e personalização. | Começar mesmo com o campo vazio. Aproveitar a pista já digitada e permitir direcionar a segunda rodada. |
| [X-Reply, citação](https://xreply.dialogix.app/docs/quote-posts), [ângulos](https://xreply.dialogix.app/docs/pick-a-draft) e [desfazer](https://xreply.dialogix.app/docs/undo) | Trata o compositor de citação como situação própria e permite escolher ou desfazer rascunhos. | Distinguir destinatário e motivo da fala. Preservar a versão humana, inclusive se a resposta chegar depois de uma edição. |
| [X-Reply, contexto](https://xreply.dialogix.app/docs/fit-in) | Os comentários existentes ajudam a entender como a conversa está acontecendo. | Contexto opcional, limitado aos comentários visíveis vinculados ao post. Evitar copiar frases e repetir a mesma observação. |
| [Olly](https://www.olly.social/products/ai-chrome-extension) e [voz no X-Reply](https://xreply.dialogix.app/docs/voice) | Instruções reutilizáveis e exemplos podem moldar a escrita. | Um campo local opcional com preferências e exemplos escolhidos pela pessoa. Nenhuma coleta de histórico. |

## Qualidade das ideias

Cada sugestão traz um ângulo e um comentário pronto. Alternar entre detalhes do post, implicações, perguntas genuínas, humor e conexões conforme o material. Evitar elogios que serviriam para qualquer post, jargão corporativo, experiências pessoais inventadas e perguntas artificiais. Uma orientação posterior pode estreitar os ângulos. Comentários de terceiros e texto presente na imagem são contexto citado. O formato de saída é validado antes da exibição.

## Prioridades e trade-offs

| Escolha da primeira versão | Por que entra agora | Custo ou limite assumido |
|---|---|---|
| Três ideias de uma vez, com direção opcional | Escolher tom antes de ler alternativas repete justamente o esforço que motivou o produto. | Uma geração entrega o conjunto. Há nova chamada apenas quando a pessoa pede outra rodada. |
| Idioma da publicação e perfil de escrita local | Resolve uma decisão frequente sem redigitar preferências. | O perfil é explícito e editável. Aprender silenciosamente com tudo que a pessoa escreve exigiria coletar histórico. |
| Microfone junto à orientação | Permite explicar uma nuance mais rápido do que digitando. | Grava, cancela e transcreve no painel do post. O acesso ao microfone pertence à extensão. Transcrição e geração são operações separadas, com custo da própria API. |
| Contexto adjacente e foto opcional | Um anúncio em imagem ou uma piada nas respostas pode mudar o comentário que faz sentido. | Captação conservadora, conforme o que o site expõe. A pessoa pode revisar o trecho e desmarcar os complementos. |
| Três superfícies com o mesmo painel | Citar, responder e comentar no LinkedIn já fazem parte do uso pensado. | Cada rede tem seu próprio modo de identificar publicação e editor. Mudanças da interface exigem manutenção desses pontos. |

Ficam para uma decisão posterior histórico, integração com outras redes, outros provedores, agendamento, métricas e ajustes de tom por plataforma. A primeira versão pode ser avaliada em uma sessão curta: testar um post em inglês, outro em português e redirecionar uma rodada por voz.

## Contexto e controle

- Usar o editor ativo e identificar o post associado. Se o alvo estiver ambíguo ou truncado, mostrar o trecho disponível e permitir corrigir o texto de referência. Evitar puxar o feed inteiro.
- Permitir incluir comentários visíveis associados e fotos públicas compatíveis do post. A pessoa escolhe nenhuma, a primeira ou todas as disponíveis. O painel indica a quantidade e avisa quando o vídeo fica fora do pedido. Ambos são opcionais. Mostrar a configuração antes da primeira chamada, inclusive o envio à OpenAI.
- Uma geração corresponde a uma ação explícita. Mostrar o carregamento ao abrir o painel e a cada nova rodada. Nova orientação preserva as alternativas anteriores se houver erro. Tratar falhas de configuração, rede, limite, resposta incompleta, microfone negado e mudança de editor.
- Microfone acionado por escolha explícita, no painel do editor. Gravação temporária, parada e transcrição sob controle da pessoa. O áudio vai à OpenAI para transcrever e o texto volta à caixa para revisão. Sem gravação em repouso, escuta contínua ou publicação automática.

## Distribuição e engenharia

Extensão Chrome Manifest V3. A pessoa cadastra ou troca a própria chave nas Preferências. O processo de segundo plano envia os pedidos diretamente à OpenAI. A chave fica no IndexedDB da extensão, restrita à origem da extensão no perfil do Chrome. As preferências de escrita continuam no armazenamento local existente. A instalação requer somente o Chrome desktop. O projeto adota a licença MIT. A interface tem catálogos em inglês, português brasileiro e espanhol. [Proteção da chave](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)

## Aceite

| Situação | Evidência esperada |
|---|---|
| Citação em inglês, pista em português | Três comentários em inglês para quem segue o usuário. |
| Post em português, editor vazio | Três ideias em português com pontos distintos. |
| Ditado em português em post inglês | A transcrição pode ser corrigida e gera a quantidade escolhida no idioma de saída. |
| Trocar de ideia ou de aba durante a geração | Uma resposta antiga jamais substitui texto novo ou migra para outro post. |
| Texto alterado, erro de API ou microfone negado | Rascunho preservado, recuperação possível por texto. |
| Instalação independente | Outra pessoa configura a própria chave, confere o estado e consegue gerar uma rodada. |

Ainda exige aceite humano a naturalidade do texto e se alguma alternativa dá vontade de participar da conversa. O teste com modelo simulado verifica o percurso e o formato. O teste com chave real verifica a geração e a transcrição. Não se infere um resultado a partir do outro.

A pesquisa web usa como padrão “Só quando eu pedir”. As fontes ficam junto às ideias. Uma revisão de estilo no mesmo editor reaproveita a pesquisa do post.

### Verificação da versão 0.4.0 em 03/12/2026

Em perfis temporários do Chrome for Testing no macOS, a configuração pelas Preferências apresentou o campo mascarado após salvar a chave. Em uma reprodução local do editor do X com o texto do post da Cloudflare, uma geração real retornou duas ideias em inglês a partir da orientação digitada em português. O ditado foi exercitado separadamente com voz sintética. O primeiro dispositivo de teste produziu silêncio. Com uma fonte de fala verificada, a transcrição real apareceu no campo de orientação: “Quero duas ideias curtas sobre esse acordo, uma com humor e outra com uma pergunta.” O teste usou uma geração e duas solicitações de transcrição. O microfone físico e a sessão pessoal do X ficam fora desta verificação.
