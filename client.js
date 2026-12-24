window.__ModuleLoader__.load({
  id: 'dsh-bob-studio',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const PANEL_ID = 'bob-studio'
    const NS = 'dsh-bob-studio'
    const API = '/bob-studio'

    let localeTranslate = null
    let workspaceService = null
    let pluginCtx = null
    let LANG = 'zh'
    try {
      const tag = document.documentElement.getAttribute('lang') || navigator.language || 'zh'
      LANG = String(tag).toLowerCase().startsWith('zh') ? 'zh' : 'en'
    } catch {
      LANG = 'zh'
    }

    const DICTS = {
      zh: {
        'nav.label': 'Bob 工作室',
        'header.title': 'Bob 工作室',
        'header.subtitle': '用一句话描述你想要的东西，剩下的交给对话里的助手：写脚本、检查模型、渲染出图。',
        'compose.title': '想做什么？',
        'compose.placeholder': '例如：白色陶瓷马克杯，杯口外径 80 mm、高 100 mm、壁厚 3 mm，放在胡桃木桌上，晨光，渲染 1920×1080 PNG，并导出 GLB。',
        'compose.examples': '试试：',
        'compose.example1': '白色陶瓷马克杯，80 mm 杯口，胡桃木桌，晨光，渲染 1920×1080 PNG',
        'compose.example2': '25 mm 管夹，带两个 M4 螺丝孔，单位 mm，导出可 3D 打印的 STL',
        'compose.example3': '黄铜台灯，加 5 秒环绕动画 GIF',
        'compose.open': '填入新会话并打开',
        'compose.opening': '正在打开新会话…',
        'compose.hint': '会打开新会话并填好这段需求。',
        'compose.nextStep': '下一步：在新会话里按回车发送，才会开始建模和渲染。',
        'compose.envNotReady': '环境未就绪，请先启动 Docker Desktop 并重新检测。',
        'compose.envChecking': '正在检测运行环境，请稍候…',
        'compose.envCheckingAgain': '正在重新检测运行环境…',
        'compose.envError': '无法确认运行环境。请检查本地插件或刷新页面后重试。',
        'compose.requirement': '运行要求：Windows / macOS 需要 Docker Desktop 正在运行；Linux x86-64 直接运行。',
        'status.checking': '正在检测环境…',
        'status.ready': '环境就绪',
        'status.notReady': '环境未就绪',
        'status.error': '环境读取失败',
        'status.retry': '重新检测',
        'status.rechecking': '检测中…',
        'mode.native': 'Linux 原生',
        'mode.docker': 'Docker Desktop',
        'mode.needDocker': '需要 Docker Desktop',
        'mode.custom': '自定义 Bob',
        'mode.system': '本机 Bob',
        'banner.dockerNotRunning': '已检测到 Docker，但引擎没有运行。请先启动 Docker Desktop，等它启动完成后点击“重新检测”。',
        'banner.dockerNotInstalled': '没有找到 Docker。请安装并启动 Docker Desktop；或者改用 Linux。',
        'banner.dockerError': '无法检查 Docker 状态。请确认 Docker Desktop 已安装并正在运行。',
        'banner.customMissing': '找不到配置的自定义 Bob 可执行文件。请检查插件配置里的 bob 路径。',
        'banner.systemMissing': '自动发现的本机 Bob 可执行文件不见了。请重新安装 Bob，或改用 Docker。',
        'banner.statusError': '无法读取插件状态：{message}',
        'gallery.title': '最近生成',
        'gallery.refresh': '刷新',
        'gallery.loading': '正在读取输出目录…',
        'gallery.emptyTitle': '还没有作品',
        'gallery.emptyBody': '在上面写下需求并开始第一次生成；渲染图和模型文件会出现在这里。',
        'gallery.error': '读取作品失败：{message}',
        'gallery.open': '在新标签页打开图片',
        'gallery.imageAlt': '渲染图 {name}',
        'gallery.folder': '输出目录',
        'gallery.images': '渲染图',
        'gallery.models': '模型文件',
        'gallery.truncated': '只显示最近 60 个文件。',
        'gallery.emptyImages': '这个目录里还没有渲染图。',
        'error.noWorkspace': '当前页面没有可用的会话服务，请刷新页面后重试。',
        'error.open': '无法打开新会话：{message}',
        'error.unknown': '未知错误',
        'error.network': '无法连接到本地插件接口。',
        'error.notLoopback': '面板接口只允许本机访问。',
        'error.badOrigin': '跨站请求被拒绝。',
        'error.notFound': '请求的文件或接口不存在。',
        'error.badRequest': '请求缺少必要参数。',
        'error.forbidden': '文件不在输出目录中。',
        'error.methodNotAllowed': '请求方法不支持。',
        'error.internal': '插件内部错误。',
      },
      en: {
        'nav.label': 'Bob studio',
        'header.title': 'Bob studio',
        'header.subtitle': 'Describe what you want in a sentence. The chat agent writes the script, checks the mesh and renders the result.',
        'compose.title': 'What do you want to make?',
        'compose.placeholder': 'For example: a white ceramic mug, 80 mm rim, 100 mm tall, 3 mm wall, on a walnut table in morning light; render a 1920×1080 PNG and export a GLB.',
        'compose.examples': 'Try:',
        'compose.example1': 'White ceramic mug, 80 mm rim, walnut table, morning light, 1920×1080 PNG',
        'compose.example2': 'Wall bracket for a 25 mm pipe with two M4 screw holes, units mm, watertight STL',
        'compose.example3': 'Brass desk lamp with a 5-second orbit, as a looping GIF',
        'compose.open': 'Fill a new chat and open it',
        'compose.opening': 'Opening a new chat…',
        'compose.hint': 'This opens a new chat with the request filled in.',
        'compose.nextStep': 'Next: press Enter in that chat to start modeling and rendering.',
        'compose.envNotReady': 'Environment not ready. Start Docker Desktop and check again first.',
        'compose.envChecking': 'Checking the environment. One moment…',
        'compose.envCheckingAgain': 'Checking the environment again…',
        'compose.envError': 'Could not confirm the environment. Check the local plugin or refresh the page, then try again.',
        'compose.requirement': 'Requirements: Docker Desktop must be running on Windows / macOS; Linux x86-64 runs natively.',
        'status.checking': 'Checking environment…',
        'status.ready': 'Ready',
        'status.notReady': 'Not ready',
        'status.error': 'Status unavailable',
        'status.retry': 'Check again',
        'status.rechecking': 'Checking…',
        'mode.native': 'Native Linux',
        'mode.docker': 'Docker Desktop',
        'mode.needDocker': 'Docker Desktop needed',
        'mode.custom': 'Custom Bob',
        'mode.system': 'Local Bob',
        'banner.dockerNotRunning': 'Docker was found, but the engine is not running. Start Docker Desktop, wait for it to finish starting, then click “Check again”.',
        'banner.dockerNotInstalled': 'Docker was not found. Install and start Docker Desktop, or use Linux.',
        'banner.dockerError': 'Could not check Docker. Make sure Docker Desktop is installed and running.',
        'banner.customMissing': 'The configured custom Bob executable was not found. Check the bob path in the plugin configuration.',
        'banner.systemMissing': 'The auto-detected local Bob executable is missing. Reinstall Bob or use Docker.',
        'banner.statusError': 'Could not read plugin status: {message}',
        'gallery.title': 'Recent results',
        'gallery.refresh': 'Refresh',
        'gallery.loading': 'Reading the output folder…',
        'gallery.emptyTitle': 'Nothing here yet',
        'gallery.emptyBody': 'Describe something above and start your first generation. Renders and model files will appear here.',
        'gallery.error': 'Could not read results: {message}',
        'gallery.open': 'Open image in a new tab',
        'gallery.imageAlt': 'Render {name}',
        'gallery.folder': 'Output folder',
        'gallery.images': 'Renders',
        'gallery.models': 'Model files',
        'gallery.truncated': 'Showing the 60 most recent files.',
        'gallery.emptyImages': 'No renders in this folder yet.',
        'error.noWorkspace': 'The session service is not available on this page. Refresh the page and try again.',
        'error.open': 'Could not open a new chat: {message}',
        'error.unknown': 'Unknown error',
        'error.network': 'Could not reach the local plugin API.',
        'error.notLoopback': 'The panel API only accepts local requests.',
        'error.badOrigin': 'Cross-site request rejected.',
        'error.notFound': 'The requested file or endpoint was not found.',
        'error.badRequest': 'The request is missing a required parameter.',
        'error.forbidden': 'The file is outside the output directory.',
        'error.methodNotAllowed': 'The request method is not supported.',
        'error.internal': 'The plugin hit an internal error.',
      },
    }

    function t(key, vars) {
      let text = null
      if (localeTranslate !== null) {
        try {
          text = localeTranslate(key, vars)
        } catch {
          text = null
        }
      }
      if (typeof text !== 'string' || text === '' || text === key) {
        const dict = DICTS[LANG] || DICTS.zh
        text = dict[key] !== undefined ? dict[key] : DICTS.zh[key] !== undefined ? DICTS.zh[key] : key
      }
      if (vars) {
        Object.keys(vars).forEach((name) => {
          text = text.split('{' + name + '}').join(String(vars[name]))
        })
      }
      return text
    }

    const EXAMPLES = ['compose.example1', 'compose.example2', 'compose.example3']

    function baseName(name) {
      const at = name.lastIndexOf('/')
      return at === -1 ? name : name.slice(at + 1)
    }

    function formatSize(bytes) {
      if (!Number.isFinite(bytes)) return ''
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    }

    function formatTime(ms) {
      try {
        return new Date(ms).toLocaleString()
      } catch {
        return ''
      }
    }

    async function readJson(response) {
      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }
      if (!response.ok || !data || data.ok === false) {
        const message = data && data.error && data.error.message ? data.error.message : `HTTP ${response.status}`
        const error = new Error(message)
        if (data && data.error && typeof data.error.code === 'string') error.code = data.error.code
        throw error
      }
      return data
    }

    const ERROR_KEYS = {
      NOT_LOOPBACK: 'error.notLoopback',
      BAD_ORIGIN: 'error.badOrigin',
      NOT_FOUND: 'error.notFound',
      BAD_REQUEST: 'error.badRequest',
      FORBIDDEN: 'error.forbidden',
      METHOD_NOT_ALLOWED: 'error.methodNotAllowed',
      INTERNAL_ERROR: 'error.internal',
    }

    function errorText(error) {
      const code = error && error.code
      const key = typeof code === 'string' ? ERROR_KEYS[code] : undefined
      if (key) return t(key)
      if (error && error.name === 'TypeError') return t('error.network')
      if (error instanceof Error && error.message) return error.message
      return t('error.unknown')
    }

    async function fetchStatus() {
      return readJson(await fetch(`${API}/status`, { cache: 'no-store' }))
    }

    async function fetchFiles() {
      return readJson(await fetch(`${API}/files`, { cache: 'no-store' }))
    }

    function BobIcon({ size = 16 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block', flex: 'none' },
        },
        h('path', { d: 'M12 2.5 20.5 7.2v9.6L12 21.5 3.5 16.8V7.2L12 2.5Z' }),
        h('path', { d: 'M3.5 7.2 12 12l8.5-4.8' }),
        h('path', { d: 'M12 12v9.5' }),
      )
    }

    function Spin() {
      return h('span', { className: 'bobs-spinner', 'aria-hidden': true })
    }

    function StatusPill({ status, error, checking }) {
      let label = t('status.checking')
      let kind = 'muted'
      let title = ''
      if (error) {
        label = t('status.error')
        kind = 'err'
        title = error
      } else if (status) {
        const runtime = status.runtime || {}
        const ready = runtime.ready === true
        let mode = t('mode.docker')
        if (runtime.mode === 'native') mode = t('mode.native')
        else if (runtime.mode === 'custom') mode = t('mode.custom')
        else if (runtime.mode === 'system') mode = t('mode.system')
        else if (runtime.mode === 'docker' && runtime.ready !== true) mode = t('mode.needDocker')
        label = ready ? `${t('status.ready')} · ${mode}` : `${t('status.notReady')} · ${mode}`
        kind = ready ? 'ok' : 'warn'
        if (status.python && status.python.version) title = `${status.python.version}`
      }
      if (checking) label = t('status.rechecking')
      return h(
        'span',
        { className: `bobs-pill bobs-pill--${kind}`, role: 'status', title },
        h('span', { className: 'bobs-pill-dot', 'aria-hidden': true }),
        label,
      )
    }

    function EnvNotice({ status, error, onRetry, checking }) {
      if (error) {
        return h(
          'div',
          { className: 'bobs-banner bobs-banner--error', role: 'alert' },
          h('div', { className: 'bobs-bannerText' }, t('banner.statusError', { message: error })),
          h('button', { className: 'bobs-btn bobs-btn--small', type: 'button', onClick: onRetry, disabled: checking }, t('status.retry')),
        )
      }
      if (!status) return null
      const runtime = status.runtime || {}
      if (runtime.ready === true) return null
      let text = t('banner.dockerError')
      if (runtime.mode === 'custom') {
        text = t('banner.customMissing')
      } else if (runtime.mode === 'system') {
        text = t('banner.systemMissing')
      } else {
        const reason = runtime.docker && runtime.docker.reason
        if (reason === 'not-running') text = t('banner.dockerNotRunning')
        else if (reason === 'not-installed') text = t('banner.dockerNotInstalled')
      }
      return h(
        'div',
        { className: 'bobs-banner', role: 'alert' },
        h('div', { className: 'bobs-bannerText' }, text),
        h('button', { className: 'bobs-btn bobs-btn--small', type: 'button', onClick: onRetry, disabled: checking }, t('status.retry')),
      )
    }

    function ImageCard({ file }) {
      const name = baseName(file.name)
      return h(
        'figure',
        { className: 'bobs-shot' },
        h(
          'a',
          { href: file.url, target: '_blank', rel: 'noreferrer', title: t('gallery.open'), 'aria-label': `${t('gallery.open')}: ${name}` },
          h('img', { src: file.url, alt: t('gallery.imageAlt', { name }), loading: 'lazy' }),
        ),
        h(
          'figcaption',
          { className: 'bobs-shotBody' },
          h('span', { className: 'bobs-shotName', title: file.name }, name),
          h('span', { className: 'bobs-shotMeta' }, `${formatTime(file.mtime)} · ${formatSize(file.size)}`),
        ),
      )
    }

    function ModelRow({ file }) {
      const name = baseName(file.name)
      return h(
        'li',
        { className: 'bobs-model' },
        h('a', { href: file.url, download: name, title: file.name }, name),
        h('span', { className: 'bobs-modelMeta' }, `${file.ext.toUpperCase()} · ${formatSize(file.size)}`),
      )
    }

    function BobStudioPanel() {
      const [status, setStatus] = useState(null)
      const [statusError, setStatusError] = useState('')
      const [statusChecking, setStatusChecking] = useState(false)
      const [files, setFiles] = useState(null)
      const [filesError, setFilesError] = useState('')
      const [filesRefreshing, setFilesRefreshing] = useState(false)
      const [prompt, setPrompt] = useState('')
      const [openError, setOpenError] = useState('')
      const [opening, setOpening] = useState(false)
      const focusTimer = useRef(null)
      const textareaRef = useRef(null)

      function loadStatus() {
        fetchStatus()
          .then((data) => {
            setStatus(data)
            setStatusError('')
          })
          .catch((error) => {
            setStatusError(errorText(error))
          })
      }

      function loadFiles(manual) {
        if (manual) setFilesRefreshing(true)
        fetchFiles()
          .then((data) => {
            setFiles(data)
            setFilesError('')
          })
          .catch((error) => {
            setFilesError(errorText(error))
          })
          .finally(() => {
            if (manual) setFilesRefreshing(false)
          })
      }

      function checkEnvironment() {
        setStatusChecking(true)
        fetchStatus()
          .then((data) => {
            setStatus(data)
            setStatusError('')
          })
          .catch((error) => {
            setStatusError(errorText(error))
          })
          .finally(() => setStatusChecking(false))
      }

      useEffect(() => {
        loadStatus()
        loadFiles(false)
        const statusTimer = setInterval(() => {
          if (!document.hidden) loadStatus()
        }, 15000)
        const filesTimer = setInterval(() => {
          if (!document.hidden) loadFiles(false)
        }, 8000)
        function onVisible() {
          if (!document.hidden) {
            loadStatus()
            loadFiles(false)
          }
        }
        document.addEventListener('visibilitychange', onVisible)
        return () => {
          clearInterval(statusTimer)
          clearInterval(filesTimer)
          document.removeEventListener('visibilitychange', onVisible)
        }
      }, [])

      useEffect(() => {
        if (textareaRef.current) textareaRef.current.focus()
      }, [])

      useEffect(() => {
        return () => {
          if (focusTimer.current !== null) clearTimeout(focusTimer.current)
        }
      }, [])

      function useExample(key) {
        const example = t(key)
        setPrompt((current) => {
          const text = typeof current === 'string' ? current.trimEnd() : ''
          return text === '' ? example : `${text}\n\n${example}`
        })
        setOpenError('')
        if (textareaRef.current) textareaRef.current.focus()
      }

      function openInChat() {
        const text = prompt.trim()
        if (text === '' || opening || !envUsable) return
        let api = workspaceService
        if (!api) {
          try {
            api = pluginCtx && typeof pluginCtx.get === 'function' ? pluginCtx.get('uiWorkspace') : null
            if (api) workspaceService = api
          } catch {
            api = null
          }
        }
        if (!api || typeof api.startSession !== 'function') {
          setOpenError(t('error.noWorkspace'))
          return
        }
        setOpenError('')
        setOpening(true)
        try {
          const result = api.startSession(undefined, {
            prompt: text,
            whenDraftExists: 'append',
          })
          if (result && typeof result.then === 'function') {
            result.then(
              () => setOpening(false),
              (error) => {
                setOpening(false)
                setOpenError(t('error.open', { message: errorText(error) }))
              },
            )
          } else {
            if (focusTimer.current !== null) clearTimeout(focusTimer.current)
            focusTimer.current = setTimeout(() => setOpening(false), 1500)
          }
        } catch (error) {
          setOpening(false)
          setOpenError(t('error.open', { message: errorText(error) }))
        }
      }

      function onPromptKeyDown(event) {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault()
          openInChat()
        }
      }

      const allFiles = files && Array.isArray(files.files) ? files.files : []
      const images = allFiles.filter((file) => file.kind === 'image')
      const models = allFiles.filter((file) => file.kind === 'model')
      const outputDir = (files && files.outputDir) || (status && status.outputDir) || ''
      const envReady = Boolean(status && status.runtime && status.runtime.ready === true)
      const envUsable = envReady && !statusError && !statusChecking
      let actionReason = ''
      if (statusChecking) actionReason = t('compose.envCheckingAgain')
      else if (statusError) actionReason = t('compose.envError')
      else if (!status) actionReason = t('compose.envChecking')
      else if (!envReady) actionReason = t('compose.envNotReady')
      const environmentSummary = [
        status && status.python && status.python.version ? status.python.version : '',
        status && status.bobVersion ? `Bob ${status.bobVersion}` : '',
      ]
        .filter(Boolean)
        .join(' · ')

      let galleryContent = null
      if (files !== null) {
        if (allFiles.length === 0) {
          galleryContent = h(
            'div',
            { className: 'bobs-empty' },
            h('span', { className: 'bobs-mark' }, h(BobIcon, { size: 22 })),
            h('p', { className: 'bobs-emptyTitle' }, t('gallery.emptyTitle')),
            h('p', { className: 'bobs-emptyBody' }, t('gallery.emptyBody')),
          )
        } else {
          galleryContent = h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'bobs-subSection' },
              h('h3', { className: 'bobs-subHeading' }, t('gallery.images')),
              images.length > 0
                ? h('div', { className: 'bobs-grid' }, images.map((file) => h(ImageCard, { key: file.name, file })))
                : h('div', { className: 'bobs-hint' }, t('gallery.emptyImages')),
            ),
            models.length > 0
              ? h(
                  'div',
                  { className: 'bobs-subSection' },
                  h('h3', { className: 'bobs-subHeading' }, t('gallery.models')),
                  h('ul', { className: 'bobs-models' }, models.map((file) => h(ModelRow, { key: file.name, file }))),
                )
              : null,
          )
        }
      } else if (!filesError) {
        galleryContent = h('div', { className: 'bobs-loading' }, h(Spin), t('gallery.loading'))
      }

      return h(
        'div',
        { className: 'bobs-root' },
        h('style', null, CSS),
        h(
          'div',
          { className: 'bobs-inner' },
          h(
            'header',
            { className: 'bobs-header' },
            h(
              'div',
              { className: 'bobs-heading' },
              h(
                'div',
                { className: 'bobs-titleRow' },
                h('span', { className: 'bobs-mark' }, h(BobIcon, { size: 22 })),
                h('h1', { className: 'bobs-title' }, t('header.title')),
              ),
              h('p', { className: 'bobs-sub' }, t('header.subtitle')),
            ),
            h(
              'div',
              { className: 'bobs-headerActions' },
              h(StatusPill, { status, error: statusError, checking: statusChecking }),
              h(
                'button',
                { className: 'bobs-btn', type: 'button', onClick: checkEnvironment, disabled: statusChecking },
                t('status.retry'),
              ),
            ),
          ),
          h(EnvNotice, { status, error: statusError, onRetry: checkEnvironment, checking: statusChecking }),
          h(
            'section',
            { className: 'bobs-card bobs-compose', 'aria-labelledby': 'bobs-compose-title' },
            h('h2', { className: 'bobs-composeTitle', id: 'bobs-compose-title' }, t('compose.title')),
            h('textarea', {
              className: 'bobs-textarea',
              ref: textareaRef,
              value: prompt,
              placeholder: t('compose.placeholder'),
              'aria-label': t('compose.title'),
              rows: 4,
              spellCheck: false,
              onChange: (event) => {
                setPrompt(event.target.value)
                setOpenError('')
              },
              onKeyDown: onPromptKeyDown,
            }),
            h(
              'div',
              { className: 'bobs-examples' },
              h('span', null, t('compose.examples')),
              EXAMPLES.map((key) =>
                h(
                  'button',
                  { key, className: 'bobs-chip', type: 'button', onClick: () => useExample(key) },
                  t(key),
                ),
              ),
            ),
            h(
              'div',
              { className: 'bobs-composeFoot' },
              h(
                'div',
                null,
                h('div', { className: 'bobs-hint' }, t('compose.hint')),
                h('div', { className: 'bobs-nextStep' }, t('compose.nextStep')),
                actionReason
                  ? h('div', { className: 'bobs-actionReason', id: 'bobs-action-reason' }, actionReason)
                  : null,
                openError ? h('div', { className: 'bobs-error', role: 'alert' }, openError) : null,
              ),
              h(
                'button',
                {
                  className: 'bobs-btn bobs-btn--primary',
                  type: 'button',
                  onClick: openInChat,
                  disabled: opening || prompt.trim() === '' || !envUsable,
                  title: envUsable ? undefined : actionReason,
                  'aria-describedby': envUsable ? undefined : 'bobs-action-reason',
                },
                t(opening ? 'compose.opening' : 'compose.open'),
              ),
            ),
            h('div', { className: 'bobs-hint' }, t('compose.requirement')),
            environmentSummary ? h('div', { className: 'bobs-envMeta' }, environmentSummary) : null,
          ),
          h(
            'section',
            { className: 'bobs-gallery', 'aria-labelledby': 'bobs-gallery-title' },
            h(
              'div',
              { className: 'bobs-galleryHead' },
              h(
                'h2',
                { className: 'bobs-sectionTitle', id: 'bobs-gallery-title' },
                t('gallery.title'),
                files && files.total > 0 ? h('span', { className: 'bobs-count' }, `${files.total}`) : null,
              ),
              h(
                'button',
                { className: 'bobs-btn bobs-btn--small', type: 'button', onClick: () => loadFiles(true), disabled: filesRefreshing },
                t(filesRefreshing ? 'gallery.loading' : 'gallery.refresh'),
              ),
            ),
            filesError
              ? h('div', { className: 'bobs-banner bobs-banner--error', role: 'alert' }, t('gallery.error', { message: filesError }))
              : null,
            galleryContent,
            files && files.truncated ? h('div', { className: 'bobs-hint' }, t('gallery.truncated')) : null,
            outputDir
              ? h(
                  'div',
                  { className: 'bobs-folder' },
                  h('span', null, t('gallery.folder')),
                  h('code', { className: 'bobs-code' }, outputDir),
                )
              : null,
          ),
        ),
      )
    }

    function BobStudioIcon(props) {
      const size = props && Number.isFinite(props.size) ? props.size : 16
      return h(BobIcon, { size })
    }

    const CSS = `
.bobs-root {
  height: 100%;
  overflow: auto;
  box-sizing: border-box;
  padding: 30px 28px 56px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.bobs-root *, .bobs-root *::before, .bobs-root *::after { box-sizing: border-box; }
.bobs-inner { max-width: 1040px; margin: 0 auto; display: grid; gap: 20px; }
.bobs-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.bobs-heading { flex: 1 1 320px; min-width: 0; }
.bobs-titleRow { display: flex; align-items: center; gap: 12px; }
.bobs-mark {
  width: 40px; height: 40px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center;
  flex: none; color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l1);
}
.bobs-empty .bobs-mark { width: 44px; height: 44px; border-radius: 14px; }
.bobs-title { margin: 0; font-size: 26px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; }
.bobs-sub { margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 14px; line-height: 1.6; max-width: 720px; }
.bobs-headerActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.bobs-pill {
  display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 10px; border-radius: 999px;
  font-size: 12px; line-height: 1; border: 1px solid transparent; white-space: nowrap;
}
.bobs-pill-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; flex: none; }
.bobs-pill--ok { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 30%, var(--dsw-alias-border-l1)); }
.bobs-pill--warn { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 30%, var(--dsw-alias-border-l1)); }
.bobs-pill--err { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, var(--dsw-alias-border-l1)); }
.bobs-pill--muted { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); border-color: var(--dsw-alias-border-l1); }
.bobs-btn {
  appearance: none; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 1; min-height: 34px; padding: 0 12px;
  border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap;
}
.bobs-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
.bobs-btn:focus-visible, .bobs-chip:focus-visible, .bobs-textarea:focus-visible, .bobs-model a:focus-visible, .bobs-shot a:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px;
}
.bobs-btn:disabled { opacity: 0.55; cursor: default; }
.bobs-btn--small { min-height: 30px; padding: 0 10px; font-size: 12px; border-radius: 7px; }
.bobs-btn--primary {
  font-weight: 600; min-height: 38px; padding: 0 16px;
  border-color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, var(--dsw-alias-bg-layer-1));
}
.bobs-btn--primary:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, var(--dsw-alias-bg-layer-1)); }
.bobs-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px; padding: 20px; }
.bobs-compose { display: grid; gap: 12px; }
.bobs-composeTitle { margin: 0; font-size: 15px; font-weight: 600; }
.bobs-textarea {
  width: 100%; min-height: 100px; resize: vertical; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px;
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: inherit; font-size: 14px; line-height: 1.6;
  padding: 12px 14px;
}
.bobs-textarea:focus { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -1px; border-color: transparent; }
.bobs-textarea::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.75; }
.bobs-examples { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.bobs-chip {
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary);
  border-radius: 999px; padding: 6px 11px; font: inherit; font-size: 12px; line-height: 1.3; cursor: pointer; text-align: left;
}
.bobs-chip:hover { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }
.bobs-composeFoot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.bobs-hint { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; max-width: 620px; }
.bobs-nextStep {
  margin-top: 6px; padding-left: 8px; border-left: 2px solid var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.5; max-width: 620px;
}
.bobs-actionReason { margin-top: 5px; color: var(--dsw-alias-state-warn-primary); font-size: 12px; line-height: 1.5; max-width: 620px; }
.bobs-envMeta { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.bobs-error { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 1.5; margin-top: 4px; }
.bobs-banner {
  display: flex; align-items: center; gap: 12px; justify-content: space-between; flex-wrap: wrap; border-radius: 12px;
  padding: 12px 14px; font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-primary);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, var(--dsw-alias-bg-layer-1));
}
.bobs-banner--error {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1));
}
.bobs-bannerText { flex: 1 1 240px; min-width: 0; }
.bobs-gallery { display: grid; gap: 14px; }
.bobs-galleryHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.bobs-sectionTitle { margin: 0; font-size: 15px; font-weight: 600; display: flex; align-items: baseline; gap: 8px; }
.bobs-count { font-size: 12px; color: var(--dsw-alias-label-secondary); font-weight: 400; }
.bobs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.bobs-shot { margin: 0; min-width: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; overflow: hidden; background: var(--dsw-alias-bg-layer-1); }
.bobs-shot a { display: block; color: inherit; text-decoration: none; }
.bobs-shot a:focus-visible { outline-offset: -2px; }
.bobs-shot img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: contain; background: var(--dsw-alias-bg-layer-2); }
.bobs-shotBody { padding: 10px 12px 12px; display: grid; gap: 4px; }
.bobs-shotName { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bobs-shotMeta { font-size: 12px; color: var(--dsw-alias-label-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bobs-subSection { display: grid; gap: 10px; }
.bobs-subHeading { margin: 0; font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); letter-spacing: 0.04em; }
.bobs-models { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.bobs-model { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 13px; }
.bobs-model a { color: var(--dsw-alias-label-primary); text-decoration: none; min-width: 0; overflow-wrap: anywhere; }
.bobs-model a:hover { color: var(--dsw-alias-brand-primary); text-decoration: underline; }
.bobs-modelMeta { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; flex: none; }
.bobs-empty { border: 1px dashed var(--dsw-alias-border-l2); border-radius: 16px; padding: 36px 24px; text-align: center; color: var(--dsw-alias-label-secondary); display: grid; justify-items: center; gap: 8px; }
.bobs-emptyTitle { color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; margin: 0; }
.bobs-emptyBody { margin: 0; font-size: 13px; line-height: 1.6; max-width: 520px; }
.bobs-folder { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.bobs-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 6px; padding: 2px 6px; overflow-wrap: anywhere;
}
.bobs-loading { color: var(--dsw-alias-label-secondary); font-size: 13px; display: flex; align-items: center; gap: 8px; padding: 8px 0; }
.bobs-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); animation: bobs-spin 0.8s linear infinite; }
@keyframes bobs-spin { to { transform: rotate(360deg); } }
@media (max-width: 720px) {
  .bobs-root { padding: 20px 14px 40px; }
  .bobs-title { font-size: 22px; }
  .bobs-header { flex-direction: column; align-items: stretch; }
  .bobs-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); }
  .bobs-card { padding: 16px; }
}
@media (prefers-reduced-motion: reduce) { .bobs-spinner { animation: none; } }
@media (pointer: coarse) {
  .bobs-btn { min-height: 38px; padding: 0 14px; }
  .bobs-btn--small { min-height: 36px; padding: 0 12px; }
  .bobs-chip { padding: 8px 13px; font-size: 13px; }
  .bobs-pill { min-height: 32px; }
}
`

    function mount(ctx, name, registration, Component) {
      ctx.effect(() => {
        const dispose = ctx.slots.inject(name, () => ctx.slots.register(registration, Component))
        return () => {
          if (typeof dispose === 'function') dispose()
        }
      })
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        pluginCtx = ctx
        const locale = ctx.locale
        if (locale !== null && locale !== undefined && typeof locale.register === 'function') {
          ctx.effect(() => {
            const dispose = locale.register(NS, DICTS)
            return () => {
              if (typeof dispose === 'function') dispose()
            }
          })
          try {
            const bound = locale.bind(NS)
            if (typeof bound === 'function') localeTranslate = bound
          } catch {
            localeTranslate = null
          }
        }
        workspaceService = typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null
        mount(
          ctx,
          'sidebar.panellist',
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 20,
            label: () => t('nav.label'),
          },
          BobStudioIcon,
        )
        mount(ctx, 'main', { name: 'main', key: PANEL_ID }, BobStudioPanel)
      },
    }
  },
})
