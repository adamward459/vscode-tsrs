const fs = require("node:fs");
const path = require("node:path");
const vscode = require("vscode");

const SECTION = "js/ts";
const TSDK_PATH = "tsdk.path";
const USE_TSGO = "experimental.useTsgo";
const OPTED_OUT = "optedOut";

async function activate(context) {
  const tsdk = path.join(context.extensionPath, "tsdk");

  context.subscriptions.push(
    vscode.commands.registerCommand("tsrs.enable", async () => {
      await context.globalState.update(OPTED_OUT, false);
      await apply(context, tsdk, true);
    }),
    vscode.commands.registerCommand("tsrs.disable", async () => {
      await context.globalState.update(OPTED_OUT, true);
      const config = vscode.workspace.getConfiguration(SECTION);
      if (isOurs(context, config.inspect(TSDK_PATH)?.globalValue)) {
        await config.update(TSDK_PATH, undefined, vscode.ConfigurationTarget.Global);
        await restartServer();
      }
      vscode.window.showInformationMessage("tsrs is off. VS Code now uses the TypeScript 7 build bundled with its extension.");
    }),
  );

  if (!context.globalState.get(OPTED_OUT, false)) {
    await apply(context, tsdk, false);
  }
}

async function apply(context, tsdk, force) {
  const config = vscode.workspace.getConfiguration(SECTION);
  const current = config.inspect(TSDK_PATH)?.globalValue;
  // A working path the user picked by hand wins.
  if (!force && current !== undefined && !isOurs(context, current) && fs.existsSync(current)) return;

  let changed = false;
  if (current !== tsdk) {
    await config.update(TSDK_PATH, tsdk, vscode.ConfigurationTarget.Global);
    changed = true;
  }
  if (config.inspect(USE_TSGO)?.globalValue !== true) {
    await config.update(USE_TSGO, true, vscode.ConfigurationTarget.Global);
    changed = true;
  }
  if (changed) await restartServer();
}

function isOurs(context, tsdkPath) {
  if (typeof tsdkPath !== "string") return false;
  const installDir = path.basename(path.dirname(tsdkPath)).toLowerCase();
  return installDir.startsWith(`${context.extension.id.toLowerCase()}-`);
}

async function restartServer() {
  try {
    await vscode.commands.executeCommand("typescript.native-preview.restart");
  } catch {
    // The TypeScript 7 extension is not active yet; it reads the new settings when it starts.
  }
}

module.exports = { activate };
