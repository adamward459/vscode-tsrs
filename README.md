# TypeScript (tsrs)

This extension makes VS Code use [tsrs](https://github.com/oxc-project/tsrs) for TypeScript and JavaScript.
tsrs is a Rust port of the TypeScript 7 compiler and language server.

The extension ships the native tsrs binary for your platform. It does not need Node.js, npm, or a global install.

## How it works

The [TypeScript 7 extension](https://marketplace.visualstudio.com/items?itemName=TypeScriptTeam.native-preview) (`TypeScriptTeam.native-preview`) starts `<tsdk>/tsgo --lsp --stdio`.
tsrs speaks the same protocol.
When this extension starts, it sets two user settings:

```jsonc
{
  "js/ts.experimental.useTsgo": true,
  "js/ts.tsdk.path": "<this extension>/tsdk"
}
```

VS Code installs the TypeScript 7 extension for you, because this extension depends on it.
`useTsgo` turns off the built-in TypeScript server, so tsrs handles all TypeScript and JavaScript files.

The extension does not change a `js/ts.tsdk.path` that you set yourself, as long as that path exists.
Workspace settings still win over user settings. A project can pin its own tsrs version in `.vscode/settings.json`.

## Commands

- **tsrs: Use Bundled TypeScript 7** removes the tsrs path. VS Code then uses the TypeScript 7 build inside `TypeScriptTeam.native-preview`. Run it before you uninstall this extension, or the setting points at a folder that no longer exists.
- **tsrs: Use tsrs** turns tsrs back on.

Run **TypeScript 7: Restart Server** if the server does not pick up a change. The "TypeScript 7" output channel names the executable it started.

## Build locally

```sh
npm ci
node scripts/build-tsdk.mjs            # tsrs for this machine, into tsdk/
npx vsce package --target darwin-arm64  # use your own target
```

`scripts/build-tsdk.mjs <target>` takes a VS Code target such as `linux-x64`, `alpine-arm64` or `win32-x64`.
The tsrs version is the `tsrs` entry in `devDependencies`.

## Release

1. Bump `version` in `package.json` and add a `CHANGELOG.md` entry.
2. Push a tag: `git tag v0.1.1 && git push origin v0.1.1`.

The `Release` workflow builds one VSIX per platform and publishes them with Marketplace [Trusted Publishing](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) (`vsce publish --oidc`). No access token is stored in the repository. It also attaches the VSIX files to a GitHub release.

## License

MIT. The bundled tsrs binary is Apache-2.0; its license and notices ship in `tsdk/`.
