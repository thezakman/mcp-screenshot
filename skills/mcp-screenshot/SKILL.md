---
name: mcp-screenshot
description: Capture, recorte, censure e confira imagens de janelas no macOS com o MCP Screenshot. Use também para buscar imagens salvas, revisar ou exportar uma galeria offline no Codex ou Claude Code.
---

# MCP Screenshot

Use as ferramentas do servidor `screenshot` pelo nome anunciado no cliente. No Claude Code, o nome pode incluir o prefixo `mcp__screenshot__`. Consulte `get_capture_guide` e `get_capture_status` antes de capturar. Confira `version`, `build.revision`, `build.entrypoint`, permissões e preferências. Um processo antigo pode continuar ativo depois da atualização. Se faltar um recurso, informe a versão carregada e peça a reconexão antes de depender dele.

## Imagens já salvas

Para conferir ou exportar uma imagem existente, recupere-a sem repetir a captura. Use `list_evidence` com `case_id`, `app_name`, `review_status`, `redacted` ou `query` conforme o pedido e o esquema disponível. A busca na versão 1 ignora acentos e maiúsculas. Continue com `after=next_cursor` até o cursor ser nulo. Se `discovery_complete=false`, sinalize que a listagem está incompleta. O filtro `redacted` indica máscaras aplicadas, sem garantir que o conteúdo esteja livre de dados sensíveis.

## Escolha da captura

- **Janela inteira.** Identifique a janela em `list_windows(detail="full")` e passe seu `window_id` e `selection_token` (como `expected_window_token`) a `capture_window(persist=true)` para salvar diretamente, sem abrir o seletor. Se várias janelas corresponderem ao pedido, identifique a correta pelo título ou peça que o usuário escolha. Use captura de monitor apenas quando o pedido abranger a tela inteira.
- **Recorte pelo conteúdo**, como “o logo da aba About” ou “o terminal sem o cabeçalho”. Na mesma conexão MCP, obtenha uma prévia com `capture_window(persist=false, include_image=true)`, sem recorte nem perfil. Inspecione a imagem. A versão 1 guarda até quatro prévias por cinco minutos na mesma conexão. Abra `select_capture_region` com a mesma janela, o pedido e `suggestion={region,source_sha256,reason}`. Use o hash da prévia e coordenadas relativas à imagem completa, com origem no canto superior esquerdo. Deixe o nome do perfil vazio. Avise que o seletor aguarda confirmação e aguarde a decisão do usuário. Se o cliente permitir configurar o tempo limite, reserve pelo menos 330 segundos por etapa. Com a imagem em foco, ⌘Z desfaz e ⇧⌘Z refaz alterações no recorte e nas máscaras.
- **Perfil fixo solicitado.** Consulte `list_capture_profiles` e use `capture_window(profile=...)` para a captura direta quando o usuário quiser reutilizar aquele enquadramento. Confira se os painéis ainda cabem no retângulo. Em caso de incompatibilidade, proponha recalibrar. Para criar um perfil, abra o seletor com um nome e deixe o usuário confirmar a região.
- **Censura.** Mesmo com perfil fixo, use o seletor revisado quando houver pedido de censura. Confirme que o servidor conectado oferece censura antes de salvar. Se o recurso estiver indisponível, informe a limitação e mantenha a captura pendente. Inspecione cada prévia e sugira máscaras com `mask_suggestion={source_sha256,masks}`; passe `redact=true` para um pedido explícito. Use coordenadas relativas à prévia inteira e omita os valores sensíveis dos argumentos e metadados. Para segredos, prefira bloco preto com cobertura total. Respeite a escolha de guardar o original. Nos servidores que oferecem essa preferência por perfil, ela controla a cópia adicional; a localização dos dados sensíveis precisa ser revista a cada imagem.

## Navegação e lotes

Quando o MCP do Burp estiver disponível, localize as abas com `list_repeater_tabs` e ative cada uma com `select_repeater_tab(tabId, expectedTitle)`. Para o Organizer, use `select_organizer_item` na coleção pedida. O MCP do Burp é opcional. A interface do aplicativo também permite navegar até o conteúdo existente, sem reenviar requisições.

Use o mesmo `case_id` no lote e um `label` legível por item, como “Repeater · DADOS-SENSIVEIS”. Se o conector fornecer um identificador, envie-o em `source_item_id` quando a ferramenta aceitar o campo. Preserve a coleção de origem no identificador se o ID só for único dentro dela. Para cada item, alterne a aba, confirme visualmente a identidade na prévia completa e só então capture. Em recortes dinâmicos, recalcule a área útil. Passe IDs anteriores em `reject_same_as`, respeitando o limite anunciado. Se o resultado repetir a imagem ou cortar conteúdo solicitado, identifique a captura afetada e corrija o enquadramento antes de prosseguir.

## Entrega

**Capturar e salvar** grava a prévia congelada aprovada. **Atualizar prévia** e trocar de janela limpam os dados do item e mantêm o projeto. Revise a nova imagem e confirme a origem antes de salvar. **Salvar apenas a seleção** retorna geometria e pode salvar um perfil. Após cancelamento ou timeout, confira o resultado e as evidências antes de repetir.

Quando o seletor retornar `metadata.persisted=true`, reutilize o ID retornado para evitar uma segunda captura. Confirme a persistência, recupere o PNG com `get_evidence(id, include_image=true)` e confira o conteúdo final. Se o limite de tamanho impedir a visualização inline, confira o arquivo local indicado nos metadados. Entregue o caminho retornado pelo servidor e indique itens pendentes em lotes parciais. Em capturas censuradas, vincule o PNG principal indicado nos metadados. Inclua o original em exportações apenas quando solicitado. Se houver descrição, descreva o que aparece no recorte, no idioma do usuário, sem transcrever valores sensíveis.

Quando o usuário quiser levar a descrição junto no próprio PNG, use `embed_description=true` com a descrição final se o servidor anunciar esse parâmetro. O texto também acompanhará o PNG censurado.

Para exportar, use `export_evidence` com 1 a 50 IDs distintos. Revise também o texto dos metadados. Entregue `html_path` e mantenha a pasta inteira para preservar os links. A galeria permite marcar imagens com **Select** e compará-las em **Compare selected**. Os filtros afetam a tela. A impressão inclui todas as imagens da exportação.
