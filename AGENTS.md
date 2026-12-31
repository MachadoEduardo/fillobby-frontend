## Language

- Use Brazilian Portuguese as the default language for responses, progress updates, explanations, documentation and user-facing interface text.
- Keep English only where required by source code, APIs, library conventions, technical identifiers or Conventional Commit types and scopes.

## Frontend visual guidelines

- Keep domain-specific components inside their respective `src/features` domain. Reserve `src/components` for primitives and components shared across multiple domains.
- Use the semantic Tailwind/CSS tokens defined in `src/styles.css` for colors, surfaces, borders, radii and interaction states. Do not hardcode visual values inside components. When the design system lacks a necessary value, add or refine a semantic token before using it.
- Keep loading, empty, success and error feedback clear, contextual and actionable. User-facing messages must use plain Brazilian Portuguese and must not expose HTTP status codes, internal error codes, stack traces or other implementation details.

## Commit handoff

- At the end of every significant change, include a suggested commit message in the final response.
- Follow the Conventional Commits format (`type(scope): description`), use an imperative description in Brazilian Portuguese, and choose the narrowest scope that accurately represents the change. Keep only `type` and technical `scope` identifiers in English; for example, `fix(auth): corrija a validação do login`.

## Fila, partidas e histórico

- A aba Fila contém sugestões e votos; a aba Partidas controla inscrições, participantes, prontidão e execução por `api.gameSessions`. Mantenha os componentes de partidas em `src/features/game-sessions/`.
- Após fechar uma rodada, navegue para Partidas apenas para quem realizou a ação. Polling não deve mudar a aba de outros usuários.
- Preserve aba e paginação de partidas (`sessionPage`) na URL. Monte e atualize por polling apenas a seção ativa; reutilize o feedback de atualização existente.
- Use os snapshots retornados pela partida e pelo histórico, não recomponha dados a partir do catálogo atual. Não implemente agenda ou RSVP sem solicitação explícita.
- O contrato `3.0.0` exige atualizar backend e frontend juntos. A CI manual aceita `companion_ref` para testar uma branch correspondente sem alterar referências fixas a cada incremento.
