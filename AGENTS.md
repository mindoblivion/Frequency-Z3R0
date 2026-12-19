# AGENTS.md

## Project Context

This is a Base44 app repository. Treat it as user-owned application code, keep changes focused on the user's request, and preserve existing project conventions.

Start with `README.md` for local setup, environment variables, and publish workflow.

## Base44 References

- CLI overview: https://docs.base44.com/developers/references/cli/get-started/overview.md
- Agent skills: https://docs.base44.com/developers/backend/overview/skills.md

If your agent supports Agent Skills, install or update Base44 skills before Base44-specific work:

```bash
npx skills add base44/skills
```

## Key Files

- `src/`: frontend application source.
- `src/api/base44Client.js`: frontend Base44 SDK client.
- `vite.config.js`: Vite config and Base44 Vite plugin setup.
- `.env.local`: local-only environment values; never commit secrets.

## Working Notes

- Use `base44 dev` as the default local development command when you need the local Base44 backend. It can run the backend and frontend together.
- When docs or code mention the frontend being started automatically, that usually means the Base44 project config includes `site.serveCommand`, for example `"serveCommand": "npm run dev"` in `base44/config.jsonc`.
- Use `npm run dev` only for frontend-only work against the hosted Base44 backend.
- Prefer the existing Base44 CLI workflow over adding new npm scripts for Base44-specific tasks.
- Reuse the existing SDK client and Vite plugin patterns before adding new Base44 integration paths.
- Run the relevant checks from `package.json` before finishing code changes.

## Shared development toolkit
Use https://github.com/mindoblivion/game-dev-toolkit and profiles/BASELINE.md. This supplements the Base44-specific instructions above; it does not replace them.

## Tool selection
- Read the Base44 skill and existing project conventions before modifying SDK, entities, auth or backend behavior.
- Graphify for mapping the imported source and Base44 service dependencies.
- Impeccable/Hallmark for focused UI review; Taste for visual direction.
- Humanizer for crew dialogue and UI copy; Diagram Design for quest, faction and survival-system flows.
- Last30Days for targeted market research. REA and Scrapling only for authorized/permitted research.

## Project safeguards
- Preserve the current Base44 deployment and keep GitHub source changes deliberately aligned; repository edits do not automatically publish to Base44.
- Protect player saves and private save records. Do not expose personal records in research or logs.
- Do not claim Android/Google Play readiness from a web build alone.
