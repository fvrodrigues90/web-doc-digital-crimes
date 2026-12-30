# Validação v3

21 testes passaram e TypeScript passou. Gates de aprovação testados com roteiro ausente, pendente, aprovado, alterado e com configurações alteradas. As quatro curvas foram comparadas com os valores exatos do usuário.

MP4 técnico motion-lab: 12 segundos, 360 quadros, 1920x1080/30fps, H.264, sem áudio, decodificado integralmente sem erros. Cenas: foto com B-roll/lettering, rota MapLibre com câmera, cidade low poly com câmera em arco e gráfico em movimento. Frames de mapa e 3D inspecionados. Loader GLB testado em frame com um triângulo sintético incorporado e sem dependências externas; fixture temporária removida após a verificação.

Skill oficial remotion-maps instalada com commit registrado. Ajuste implementado para servir diretamente a URL absoluta do worker ES Module local do MapLibre 6; a variante Blob com import relativo falhou e foi substituída antes do teste final.

ThreeNative: inicialização MCP, listagem das 13 ferramentas filtradas e consulta Poly Haven de modelos CC0 passaram. Openverse: servidor MCP e listagem das ferramentas passaram; API externa bloqueada por Cloudflare HTTP403. Flow: inicialização e flow_status passaram; connected=false/logged_in=false. Nenhuma imagem gerada ou crédito usado.

Configurações são locais ao projeto. Clientes já abertos devem ser recarregados para registrar MCPs. O chat atual usa as integrações por scripts SDK/CLI. Não foi iniciado nem aprovado automaticamente nenhum novo episódio. O roteiro de exemplo Sumatra está completo e aguarda aprovação editorial.
