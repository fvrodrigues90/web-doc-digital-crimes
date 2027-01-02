# Production kit

Para cada objeto principal, use o link indicado se disponível para download oficial, sem reconfirmação de autoria ou licença. Ofereça a criação do zero e um campo livre para outro link, inclusive quando o seletor do Blender omitir esse campo. Um link enviado diretamente já conta como escolha desse modelo. Verifique origem e licença. Conserve os créditos e as condições de publicação separadamente da seleção. Registre approvedFromScratch=true apenas com autorização expressa. Se a opção ficar indisponível, preserve o plano anterior e pergunte antes de substituir. Não trate uma busca sem resultado como autorização.

Quando o link de um modelo falhar, busque outros modelos disponíveis da mesma classe. Mostre somente alternativas pertinentes com link, autor e download confirmado. Pergunte qual usar e deixe sempre o campo de texto livre para outro link. Se não houver correspondência ou se a busca falhar, peça um link no campo livre. Não troque automaticamente de modelo. A modelagem do zero continua sujeita à aprovação do usuário.

## Seleção de modelos desde a primeira busca

Para apresentar qualquer modelo, inclusive se houver só um resultado ou nenhum, use o formulário do kit e a pergunta com resposta livre no chat. Evite seletores do plugin que abrem sem campo de URL. Consulte o catálogo sem abrir esse seletor. Informe parte, cena, tempo local, ação, enquadramento, detalhes visíveis e a adequação de cada opção. Diferencie informações do autor de detalhes já verificados. Mostre autor, link, licença e limitações. Mantenha o campo manual desde a primeira escolha e em cada substituição. Se o usuário selecionar enviar outro link sem colá-lo, abra uma pergunta só de texto antes de importar. Um URL recebido tem prioridade.

Execute node scripts/model-asset-manager.mjs choose briefing.json selecao.html e passe o JSON produzido à ferramenta de perguntas com resposta livre. Entregue também o link do HTML com o campo de URL visível. O briefing requer role, scene, time, action, camera e details. Use query para o termo do catálogo e candidates para os resultados conferidos, cada um com fit explicando seu uso. Nunca publique o briefing do episódio no repositório.

## Melhorias solicitadas pelo usuário
A cada melhoria, implementar o comportamento no código reutilizável e na cópia de produção, incluir teste de regressão, executar os testes, publicar em fvrodrigues90/web-doc-digital-crimes e verificar com node scripts/check-improvement.mjs SHA. Informar o commit confirmado ou a pendência concreta. Manter dados e originais do episódio fora do Git. Documentar a regra sem implementá-la é insuficiente.

## Digital Crimes
Em novos documentários, use docs/BRIEFING-DIGITAL.md e config/digital-crimes.json. A abertura ilustrada e o apresentador de chapéu vermelho têm prioridade. Mantenha o kit de mapas e os modelos 3D disponíveis por contexto. A identidade e as mudanças desta série pertencem ao repositório web-doc-digital-crimes.

## Continuidade da atuação
Consulte design/acting/Expressoes.pdf, design/acting/Movimentos.pdf, design/acting/catalog.json, design/hands/Biblia-Maos.pdf e design/standing/Biblia-Em-Pe.pdf ao planejar o apresentador e o elenco secundário. Use `posePhoneHand(rig, phone, 'show'|'read'|'call')` para garantir smartphones sempre na vertical (retrato) e `src/digital/standing.mjs` (`ST01–ST12`) para posturas naturais em pé com braços relaxados ao lado das coxas. Registre no roteiro o movimento, a emoção, a intensidade, o início e a sustentação para cada aparição, inclusive depois do primeiro minuto. Preserve o olhar e o contato da mão com o objeto ao cortar. Use a voz aprovada para determinar a articulação da boca. Faça a revisão também no tamanho de exibição final.
