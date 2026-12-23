# Bob 3D builder for DeepSeek Harness

Turn a sentence into a checked 3D model and a render, right inside chat.

English | [中文](README.zh.md)

![A white ceramic mug on a walnut table, rendered with Bob](assets/screenshot-mug.png)

`dsh-bob-studio` adds [Bob](https://github.com/Bndrwe/bob), a 3D modeling and
rendering engine, to DeepSeek Harness as MCP tools. You describe what you want;
the agent writes a short `.pipe` script, checks every part, exports the model and
renders an image. No Bob language needed on your side.

## What you can ask for

> Make a white ceramic mug, 80 mm rim diameter, 100 mm tall, 3 mm wall, on a
> walnut table in morning window light. Render a 1920×1080 PNG and export a GLB.

> A wall bracket for a 25 mm pipe with two screw holes, as a watertight STL for
> 3D printing.

> A brass desk lamp and a 5 second camera orbit around it as a looping GIF.

The plugin exposes these tools (under the `bob` MCP server):

| Tool | What it does |
| --- | --- |
| `mcp__bob__spec` | Bob language reference (`materials`, `scene`, `anim`, `rig`, `cli`, …) |
| `mcp__bob__eval` | Runs a script, reports faces, watertightness, volume and warnings; exports GLB / STL / OBJ / 3MF |
| `mcp__bob__render` | Renders PNG / GIF / Y4M and shows the PNG in chat |
| `mcp__bob__inspect` | Checks an existing STL or OBJ mesh |
| `mcp__bob__live_preview` | Opens a live 3D preview that updates on every save |

## Requirements

- DeepSeek Harness **0.3.0-rc.4** or newer (the Web and Desktop profiles include
  the MCP manager this plugin registers with).
- **Python 3.8+**. The Windows `py` launcher or `python` on `PATH` is detected
  automatically. The plugin starts Bob's MCP server with it.
- **Linux x86-64:** nothing else; the bundled Bob binary runs natively.
- **Windows x86-64 and macOS:** **Docker Desktop** (or another Docker engine)
  must be installed and running. Bob is a Linux binary, so the plugin runs it in
  a tiny scratch image built locally on first use.
- **Apple Silicon:** works only through Docker's `linux/amd64` emulation and is
  untested. Native ARM builds are not included.

No separate Bob installation is needed: the official Bob 1.1.1 binary and MCP
server are bundled (MIT, see [NOTICE](NOTICE)).

## Install

From the DSH **Plugins** page, choose **Add plugin**, enter `dsh-bob-studio`,
and install it. On a terminal with a plain `dsh web` profile:

```sh
dsh plugin --profile web add dsh-bob-studio
```

The Desktop app uses its own profile; install there through **Plugins → Add
plugin** instead of the terminal. If DSH asks for a restart, restart it once,
then open a new session. The first tool call may take a little longer because
the local Docker image is built once.

## Use

Just describe the part or scene in chat. The agent reads `spec` once, writes a
script, calls `eval` until the checks are clean (`WT=ok`) and warnings are
resolved, previews the composition, then renders the final image and exports.

- Outputs go to `~/bob-studio` by default. Pass a `cwd` to a tool to work in
  another folder; relative paths in that tool call resolve there.
- Bob works in **metres** by default. For 3D printing, ask for `units("mm")`.
- `eval` exports only the **last part** unless you ask for the whole scene
  (`scene: true` in the tool).
- A 1920×1080, 128 spp interior render can take minutes on CPU; start with
  `preview: true` or a smaller size when iterating.

## Visual panel: Bob studio

The plugin adds **Bob studio** to the DSH sidebar. Open it to get:

- a prompt box with example requests, and a button that opens a new chat with
  the request filled in (press Enter in that chat to start the generation);
- a live environment check: Python, and on Windows/macOS whether Docker Desktop
  is running; a failed check shows what to fix and a **Check again** button;
- a gallery of recent renders and self-contained model files (GLB, STL, 3MF)
  from the default output folder. Images open full-size in a new tab; model
  files are downloadable there. OBJ/glTF files with separate companion files
  are not listed, so downloads are complete.

The panel lists only the default output directory (`~/bob-studio`, or the
`outputDir` configured for the plugin). If the assistant writes files to a
  different `cwd`, they do not appear in this gallery. The panel's status and file
endpoints are local-only: the DSH page must be opened from the same machine
(`127.0.0.1`).

Until the environment check reports ready, the panel's opening button is
disabled and a visible note explains the current state (checking, unavailable,
or what to start). The gallery stays readable in that state.

## How it runs

The bundle contains a small Host plugin (`index.js`), Bob's MCP server
(`server/bob-mcp.py`, `server/bob-live.py`) and the Bob 1.1.1 Linux x86-64
binary (`vendor/bob-linux-x86_64`).

- On **Linux x86-64** Bob runs directly from the package.
- On **Windows and macOS** the plugin writes a small launcher that runs
  `server/bob-run.py`. It builds `dsh-bob:1.1.1` from `vendor/Dockerfile` if it
  is missing, mounts the current folder at `/work`, mounts any extra absolute
  paths, and rewrites their arguments. The current folder is the tool's `cwd`.
- The Host plugin registers one MCP server named `bob` through DSH's
  `mcpManager`; disabling or removing the plugin removes its tools. Nothing is
  written to your profile when the plugin is off.
- The **Bob studio** panel is a separate Client entry in the same bundle. It
  reads `/bob-studio/status` and `/bob-studio/files` from the Host and opens a
  new chat through DSH's own session service; it never starts the agent by
  itself.

## Configuration

Defaults work on most machines. To override them, add a row config in the
profile's `cordis.patch.yml` (the plugin's row id is `bob-mcp`):

```yaml
- id: bob-mcp
  config:
    python: C:\Python311\python.exe   # or a command on PATH; auto-detected when omitted
    pythonArgs: []                     # e.g. [ -3 ] when python is the py launcher
    outputDir: D:\bob-work             # default: ~/bob-studio
    bob: C:\Users\me\.local\bin\bob.cmd # use an existing Bob instead of the bundled one
    serverName: bob                    # MCP namespace; change if "bob" is already taken
    toolCallTimeoutMs: 1200000         # default: 20 minutes
```

- `bob` may point to the `bob.cmd` installed by Bob's own Windows installer
  (WSL) if you prefer that over Docker.
- `python` runs Bob's MCP server, not Bob itself. On Windows the `py` launcher
  is tried first, then `python`, then `python3`.
- The environment variable `DSH_BOB_PYTHON` is also honored when `python` is not
  set in the row config.

## Troubleshooting

- **Plugin row failed / "requires Python 3.8+"** — install Python 3, make sure
  `py -3 --version` (Windows) or `python3 --version` works, then set `python`
  in the row config if needed.
- **"Docker Desktop is not running"** — start Docker Desktop, wait until its
  engine is ready, and retry the tool call. Bob studio shows the same check; it
  remains usable as a gallery while Docker is down, but generating or rendering
  needs the engine. On Linux x86-64 Docker is not used at all.
- **First call is slow or fails while building** — the plugin builds the
  scratch image `dsh-bob:1.1.1` from the bundled binary; check `docker version`
  works in a terminal.
- **"bob was not found"** — only happens when `bob` is set explicitly; point it
  at a real executable.
- **A render times out** — use `preview: true`, reduce `size` or `spp`, or raise
  `toolCallTimeoutMs`.

## Credits and license

The plugin code is MIT-licensed (see [LICENSE](LICENSE)). It bundles Bob
v1.1.1 and Bob's MCP server / live preview under Bob's MIT license; details and
the binary checksum are in [NOTICE](NOTICE) and
[`vendor/LICENSE-bob`](vendor/LICENSE-bob). Bob is a third-party project by
Bndrwe, not an official part of DeepSeek Harness.
