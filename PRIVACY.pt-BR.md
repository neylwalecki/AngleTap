# Privacidade no AngleTap

[English](PRIVACY.md) · [Español](PRIVACY.es.md)

O AngleTap ajuda você a escrever comentários no X e no LinkedIn. Nas Preferências, você escolhe se quer ativar os pedidos à OpenAI usando sua própria chave. A extensão não usa contas do AngleTap, ferramentas de análise de uso ou servidores do desenvolvedor.

- **Ao abrir um editor**, a extensão identifica o post e posiciona o botão junto ao rascunho. Ao abrir o painel de ideias ou gerar outra rodada, envia à OpenAI o texto do post, o identificador do autor quando disponível, o rascunho, suas orientações, as preferências de escrita e idioma e as ideias anteriores daquele editor.
- **Fotos e comentários são opcionais.** Você pode permitir o envio das URLs de fotos públicas compatíveis e de até três comentários próximos. É possível desmarcá-los para uma nova rodada. Vídeos ficam fora do pedido.
- **A pesquisa na web** pode usar o post, o autor, sua orientação e as fotos permitidas. A OpenAI pode usar seus provedores de pesquisa. Os resultados com fontes podem ser reaproveitados ao refinar o mesmo post naquele editor. O padrão é pesquisar só quando você pedir.
- **O ditado** usa o microfone quando você solicita. Você pode cancelar a gravação antes do envio. Ao escolher concluir e transcrever, o áudio segue para a OpenAI. Você pode editar a transcrição.
- **Ao escolher uma ideia**, apenas o comentário é inserido no rascunho da rede. Você decide quando publicar.

A chave fica no IndexedDB da extensão neste perfil do Chrome e segue por HTTPS à OpenAI para autenticar os pedidos. Quem tem acesso ao perfil pode conseguir recuperá-la. As preferências e os exemplos de escrita ficam armazenados localmente. As sugestões e pesquisas permanecem na memória enquanto o editor existir. A rede social gerencia os próprios rascunhos.

Você pode trocar a chave, apagar seus exemplos, limitar os dados opcionais ou desativar os pedidos nas Preferências. Desinstalar o AngleTap apaga o armazenamento local da extensão. Você pode revogar a chave na conta da OpenAI. O AngleTap usa `store: false` na API Responses. A OpenAI aplica as condições de tratamento e retenção da sua conta. [Controles de dados da API](https://platform.openai.com/docs/guides/your-data)

O desenvolvedor usa os dados exclusivamente para as funções descritas. Não vende os dados nem os usa para publicidade ou decisões de crédito. Para falar com o mantenedor, use o repositório do AngleTap no GitHub. Evite incluir chaves, gravações ou rascunhos privados em questões públicas.
