# Bob 3D 建模（DeepSeek Harness 插件）

在对话里用一句话生成经过检查的 3D 模型和渲染图。

[English](README.md) | 中文

![用 Bob 渲染的白色陶瓷马克杯与胡桃木桌](assets/screenshot-mug.png)

`dsh-bob-studio` 把 [Bob](https://github.com/Bndrwe/bob)（3D 建模与渲染引擎）作为
MCP 工具接入 DeepSeek Harness。你描述需求，助手会写一段简短的 `.pipe` 脚本、检查每个
零件、导出模型并渲染图片，你不需要自己写 Bob 语言。

## 能做什么

> 做一个白色陶瓷马克杯，杯口外径 80 mm、高 100 mm、壁厚 3 mm，放在胡桃木桌上，晨光，
> 渲染 1920×1080 PNG 并导出 GLB。

> 一个 25 mm 管子的墙面支架，带两个螺丝孔，导出可 3D 打印的封闭 STL。

> 一盏黄铜台灯，以及围绕它转 5 秒的循环 GIF。

插件提供以下工具（MCP 服务器名 `bob`）：

| 工具 | 作用 |
| --- | --- |
| `mcp__bob__spec` | Bob 语言参考（materials、scene、anim、rig、cli…） |
| `mcp__bob__eval` | 运行脚本，报告面数、是否封闭、体积和警告；导出 GLB / STL / OBJ / 3MF |
| `mcp__bob__render` | 渲染 PNG / GIF / Y4M，并在对话中显示 PNG |
| `mcp__bob__inspect` | 检查已有 STL / OBJ 是否封闭 |
| `mcp__bob__live_preview` | 打开实时 3D 预览，保存脚本即更新 |

## 环境要求

- DeepSeek Harness **0.3.0-rc.4** 或更高（Web / Desktop 默认带有本插件使用的 MCP 管理器）。
- **Python 3.8+**。Windows 上会自动寻找 `py` 启动器或 PATH 里的 `python`；Bob 的
  MCP 服务由它启动。
- **Linux x86-64**：直接运行内置的 Bob 二进制，不需要其他依赖。
- **Windows x86-64 与 macOS**：如果官方原生 Bob 安装在标准位置（Windows 为
  `%USERPROFILE%\.local\bin\bob.exe`，macOS 为 `~/.local/bin/bob`），插件会自动发现并
  直接使用，不需要 Docker。否则需要**已启动的 Docker Desktop**（或其他 Docker 引擎）；
  Bob 是 Linux 二进制，插件会在首次调用时用内置文件构建一个极小的本地镜像来运行它。
- **Apple Silicon**：安装了官方原生 macOS Bob 时优先使用；否则只能通过 Docker 的
  `linux/amd64` 模拟运行，尚未验证；插件本身未包含 ARM 原生版本。

无需单独安装 Bob：包内带有官方 Bob 1.1.1 二进制和 MCP 服务（MIT 许可，见
[NOTICE](NOTICE)）。上游的原生 Windows/macOS Bob 仍标记为实验性；如果你想避开 Docker，
可以自行安装 Bob 1.2.1 或更新版本（见“配置”）。

## 安装

在 DSH 的**插件**页选择**添加插件**，输入 `dsh-bob-studio` 安装。使用普通
`dsh web` 配置时也可以在终端运行：

```sh
dsh plugin --profile web add dsh-bob-studio
```

Desktop 使用自己的配置，请通过**插件 → 添加插件**安装，不要用终端命令装到 web
配置。如果 DSH 提示需要重启，请重启一次，然后打开新会话。如果使用 Docker 回退，首次调用
工具时会构建一次本地 Docker 镜像，可能稍慢。

## 使用

直接在对话里描述零件或场景。助手会先读一次 `spec`，写脚本，反复调用 `eval`
直到检查通过（`WT=ok`）、警告处理完，再预览构图，最后渲染正式图片并导出文件。

- 默认输出目录是 `~/bob-studio`。给工具传 `cwd` 可以换到其他文件夹；该次调用中的相对路径都相对它解析。
- Bob 默认单位是**米**。要 3D 打印时，让助手在脚本里写 `units("mm")`。
- `eval` 默认只导出**最后一个零件**；导出整个场景需要在工具参数里设 `scene: true`。
- 1920×1080、128 spp 的室内渲染在 CPU 上可能需要几分钟；调整时先用
  `preview: true` 或较小尺寸。

## 可视化面板：Bob 工作室

侧边栏会出现 **Bob 工作室**。打开后提供：

- 需求输入框和示例需求；点击按钮会打开一个新会话并填好需求（在新会话按回车
  才会开始生成）；
- 实时环境检测：Python、最终选用的 Bob 引擎（内置、本机、自定义或 Docker），以及能
  获取到的 Bob 版本；在选用 Docker 但未启动时，未就绪会显示说明和“重新检测”按钮；
- “最近生成”画廊：显示默认输出目录里的渲染图和自包含的模型文件（GLB、STL、3MF），
  图片可在新标签页打开，模型文件可直接下载。带有独立材质的 OBJ/glTF 不会列出，
  以免下载不完整。

画廊只列出默认输出目录（`~/bob-studio`，或插件配置的 `outputDir`）里的文件；
如果助手写到了其他 `cwd`，它们不会出现在这里。面板的状态和文件接口仅接受本机
请求：DSH 页面需要在同一台机器上（`127.0.0.1`）打开。

在环境检测确认就绪之前，面板的打开按钮会禁用，并在按钮旁显示当前状态说明
（检测中、无法确认，或需要启动什么）；画廊在该状态下仍然可以浏览。

## 运行方式

包内包含一个很小的 Host 插件（`index.js`）、Bob 的 MCP 服务
（`server/bob-mcp.py`、`server/bob-live.py`）以及 Bob 1.1.1 的 Linux x86-64
二进制（`vendor/bob-linux-x86_64`）。

- **Linux x86-64**：直接运行包内二进制。
- **Windows 与 macOS**：Bob 的选用顺序是：显式 `bob` 配置 → 官方安装器标准位置下的原生
  Bob（用 `bob version` 探测）→ Docker。Docker 回退会生成一个小启动器，调用
  `server/bob-run.py`。它会在需要时用 `vendor/Dockerfile` 构建 `dsh-bob:1.1.1`，把当前
  文件夹挂载到 `/work`，把额外的绝对路径挂载进容器并改写参数。当前文件夹就是工具调用时的
  `cwd`。
- Host 插件通过 DSH 的 `mcpManager` 注册一个名为 `bob` 的 MCP 服务器；关闭或卸载插件会
  移除这些工具。插件关闭时不会向配置写入任何内容。
- **Bob 工作室** 面板是同一个包里的 Client 入口：它从 Host 读取
  `/bob-studio/status` 和 `/bob-studio/files`，并通过 DSH 自己的会话服务打开新会话；
  面板本身不会自动启动 Agent。

## 配置

大多数机器用默认值即可。要覆盖默认值，在配置的 `cordis.patch.yml` 中给插件行（行 id 为
`bob-mcp`）加配置：

```yaml
- id: bob-mcp
  config:
    python: C:\Python311\python.exe   # 或 PATH 中的命令；省略时自动检测
    pythonArgs: []                     # 例如 python 是 py 启动器时写 [ -3 ]
    outputDir: D:\bob-work             # 默认 ~/bob-studio
    bob: C:\Users\me\.local\bin\bob.exe # 可选：强制指定 Bob，而不是自动检测
    serverName: bob                    # MCP 命名空间；如 "bob" 被占用可改名
    toolCallTimeoutMs: 1200000         # 默认 20 分钟
```

- `bob` 是可选的。不设置时，Linux x86-64 使用内置二进制；其他系统先尝试标准安装位置的
  原生 Bob，再回退到 Docker。设置 `bob` 会强制使用该命令。
- `bob` 可以指向原生 exe，或指向 Bob 官方 Windows 安装器在 WSL 回退时生成的 `bob.cmd`。
- 安装上游原生 Bob：使用官方安装器。Windows 上可运行
  `irm https://raw.githubusercontent.com/bndrwe/bob/main/tools/install.ps1 | iex`。
  原生版本能运行时，安装器会把 `bob.exe` 放进 `%USERPROFILE%\.local\bin`；否则会回退到
  WSL 并生成 `bob.cmd`（需要把 `bob` 手动指向该包装器）。macOS 上原生版本能运行时会安装到
  `~/.local/bin/bob`。
- `python` 用来启动 Bob 的 MCP 服务，不是 Bob 本身。Windows 上会依次尝试 `py`、`python`、
  `python3`。
- 未在行配置中设置 `python` 时，也会读取环境变量 `DSH_BOB_PYTHON`。

## 常见问题

- **插件行加载失败 / “需要 Python 3.8+”**：安装 Python 3，确认
  `py -3 --version`（Windows）或 `python3 --version` 可用；必要时在行配置里写 `python`。
- **“Docker Desktop is not running”**：启动 Docker Desktop，等引擎就绪后重试工具调用。
  Bob 工作室会显示同样的检测；Docker 未运行时仍可浏览画廊，但生成和渲染需要引擎。
  如果面板显示“本机 Bob”，就不会再检查 Docker。Linux x86-64 完全不依赖 Docker。
- **首次调用很慢或构建失败**：插件正在用内置二进制构建 `dsh-bob:1.1.1`；先在终端确认
  `docker version` 正常。只有未找到本机 Bob 时才会走这条路径。
- **“bob was not found”**：手动配置的 `bob`（或自动发现的本机 Bob）缺失，或未通过
  `bob version` 探测。修正路径、重装原生 Bob，或者去掉 `bob` 配置，让插件回退到 Docker。
- **渲染超时**：用 `preview: true`，降低 `size` 或 `spp`，或调大 `toolCallTimeoutMs`。

## 致谢与许可

插件代码使用 MIT 许可（见 [LICENSE](LICENSE)）。包内包含 Bob v1.1.1 二进制和 Bob 的 MCP
服务 / 实时预览，均按 Bob 的 MIT 许可分发；来源、提交版本和二进制校验值见
[NOTICE](NOTICE) 和 [`vendor/LICENSE-bob`](vendor/LICENSE-bob)。Bob 是 Bndrwe 的第三方
项目，不属于 DeepSeek Harness 官方组件。
