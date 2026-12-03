# AngleTap

[English](README.md) · Português (Brasil) · [Español](README.es.md)

Encontre um jeito seu de entrar na conversa no X ou no LinkedIn. Abra o AngleTap junto ao post para receber ideias de resposta, citação ou comentário. Digite ou dite uma orientação, escolha uma sugestão e edite o texto no rascunho da própria rede.

![Duas respostas em inglês a um post sobre filmar com uma luminária, a partir de uma orientação em português](docs/images/reply-pt-BR.png)

## Instalar no Chrome

1. Baixe o repositório em **Code → Download ZIP** e extraia o conteúdo em uma pasta que pretende manter.
2. Abra `chrome://extensions` no Chrome para computador, versão 116 ou superior. Ative o **Modo do desenvolvedor**, clique em **Carregar sem compactação** e selecione a pasta **extension** dentro do projeto extraído.
3. Abra as **Preferências** do AngleTap. Cole sua [chave de API da OpenAI](https://platform.openai.com/api-keys), clique em **Salvar chave**, confira os dados enviados, ative os pedidos e salve as preferências. A OpenAI cobra pelo uso da API na sua conta.
4. Atualize as abas abertas do X ou do LinkedIn. Abra o campo de resposta, citação ou comentário e clique em **AngleTap**. A ideia escolhida entra na posição do cursor ou substitui o trecho selecionado. **Desfazer última inserção** reverte essa edição. Você decide quando publicar.

| Abra o AngleTap ao lado de Responder | Escolha uma ideia para inseri-la no cursor |
| --- | --- |
| [![Abra o AngleTap ao lado de Responder](docs/images/launcher-pt-BR.png)](docs/images/launcher-pt-BR.png) | [![Escolha uma ideia para inseri-la no cursor](docs/images/draft-pt-BR.png)](docs/images/draft-pt-BR.png) |

## Comentar do seu jeito

- A interface acompanha o idioma do Chrome e está disponível em inglês, português brasileiro e espanhol. No modo **Auto**, as sugestões seguem o idioma do post. Você pode ditar em português e receber respostas em inglês, ou escolher o idioma de saída.
- Clique em **Ditar**, permita o uso do microfone quando o Chrome solicitar e conclua a gravação. Confira a transcrição antes de gerar outra rodada. Em **Sua voz**, salve preferências e exemplos para os próximos posts.
- Abra **Referência** para conferir o texto, as fotos permitidas e os comentários visíveis. Vídeos ficam fora do pedido. A pesquisa na web começa em **Só quando eu pedir**. Depois de pesquisar, um “deixa mais curto” no mesmo editor reaproveita as fontes. Os links ficam ao lado das ideias.
- O ícone da barra de ferramentas abre as Preferências. Use **Alt/Option + Shift + A** no editor ou configure outro atalho em `chrome://extensions/shortcuts`.

## Privacidade e desenvolvimento

A extensão se comunica diretamente com a OpenAI. A chave fica neste perfil do Chrome e é enviada à OpenAI para autenticar os pedidos. Consulte a [política de privacidade](PRIVACY.pt-BR.md). Se você usava o antigo auxiliar Python, cole a chave uma vez nas Preferências.

Para testar, execute `node --test tests/*.test.cjs` e `node tests/browser_check.cjs` na pasta do projeto. Os testes de navegador usam Chrome ou Chromium, perfis temporários e respostas simuladas da API. Use `ANGLETAP_CHROME` para indicar o executável, se necessário.

[Especificação em português](docs/SPEC.pt-BR.md) · [Licença MIT](LICENSE)
