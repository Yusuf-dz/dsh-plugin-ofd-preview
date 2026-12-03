window.__ModuleLoader__.load({
  id: '@local/ofd-preview',
  factory: function (require) {
    var React = require('react')
    var h = React.createElement
    var useEffect = React.useEffect
    var useRef = React.useRef
    var useState = React.useState
    var BODY_ID = '@local/ofd-preview/ofd'
    var NS = 'ofdPreview'

    var zh = {
      title: 'OFD 预览', loading: '正在加载 OFD 阅读器…', waiting: '等待文档传入…',
      left: '左栏', right: '右栏', find: '查找', first: '首页', prev: '上一页', next: '下一页', last: '末页',
      zoom: '缩放', adaptW: '自适应宽度', adaptP: '自适应页面', fitW: '适宽', fitP: '适页', fitH: '适合高度',
      select: '选择', hand: '手型', rotL: '左转', rotR: '右转', property: '文档属性'
    }
    var en = {
      title: 'OFD Preview', loading: 'Loading OFD reader…', waiting: 'Waiting for document…',
      left: 'Left panel', right: 'Right panel', find: 'Find', first: 'First', prev: 'Previous', next: 'Next', last: 'Last',
      zoom: 'Zoom', adaptW: 'Fit width', adaptP: 'Fit page', fitW: 'Fit W', fitP: 'Fit P', fitH: 'Fit height',
      select: 'Select', hand: 'Hand', rotL: 'Rotate left', rotR: 'Rotate right', property: 'Properties'
    }
    function labelsOf(t) {
      return {
        L_WAITING: t('waiting'),
        L_LEFT: t('left'), L_RIGHT: t('right'), L_SEARCH: t('find'),
        L_FIRST: t('first'), L_PREV: t('prev'), L_NEXT: t('next'), L_LAST: t('last'),
        L_ZOOM: t('zoom'), L_ADAPTW: t('adaptW'), L_ADAPTP: t('adaptP'),
        L_FITW: t('fitW'), L_FITP: t('fitP'), L_FITH: t('fitH'),
        L_SELECT: t('select'), L_HAND: t('hand'), L_ROTL: t('rotL'), L_ROTR: t('rotR'),
        L_PROPERTY: t('property')
      }
    }
    // The heavy runtime (Vue + Element UI + ofd-lzy, ~3.8 MB) is a package-local
    // chunk loaded only when an OFD body actually mounts.
    function OfdBody(props) {
      var t = props.t
      var content = props.content
      var createHtmlRef = useRef(null)
      var [html, setHtml] = useState(null)

      useEffect(function () {
        var cancelled = false
        require.async('./client.ofd-runtime.js').then(function (mod) {
          if (cancelled) return
          createHtmlRef.current = mod.createHtml
          setHtml(mod.createHtml(labelsOf(t)))
        })
        return function () { cancelled = true }
      }, [])

      var bytes = content && content.kind === 'bytes' ? content.data : null
      if (!html || !bytes) {
        return h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#909399', fontSize: 13 } }, t('loading'))
      }
      return h(OfdFrame, { html: html, bytes: bytes })
    }

    function OfdFrame(props) {
      var iframeRef = useRef(null)
      var sentRef = useRef(false)
      var bytesRef = useRef(props.bytes)
      bytesRef.current = props.bytes
      var [url, setUrl] = useState(null)

      useEffect(function () {
        var u = URL.createObjectURL(new Blob([props.html], { type: 'text/html' }))
        setUrl(u)
        return function () { URL.revokeObjectURL(u) }
      }, [props.html])

      useEffect(function () {
        function onMessage(e) {
          var iframe = iframeRef.current
          if (!iframe || e.source !== iframe.contentWindow) return
          var m = e.data
          if (!m || m.type !== 'ofd-lzy:ready' || sentRef.current) return
          sentRef.current = true
          var data = bytesRef.current
          if (!data) return
          var buf = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
          iframe.contentWindow.postMessage({ type: 'ofd-lzy:load', buffer: buf }, '*')
        }
        window.addEventListener('message', onMessage)
        return function () { window.removeEventListener('message', onMessage) }
      }, [])

      return h('iframe', {
        ref: iframeRef,
        src: url,
        title: 'OFD',
        sandbox: 'allow-scripts allow-modals',
        style: { width: '100%', height: '100%', border: 0, display: 'block', background: '#fff' }
      })
    }

    return {
      inject: ['slots', 'documentPreviews', 'locale'],
      apply: function (ctx) {
        ctx.effect(function () { return ctx.locale.register(NS, { zh: zh, en: en }) })
        var t = ctx.locale.bind(NS)
        ctx.effect(function () {
          return ctx.documentPreviews.register({
            id: BODY_ID,
            extensions: ['ofd'],
            binaryExtensions: ['ofd'],
            priority: 'extension',
            title: function () { return t('title') },
            loading: 'bytes-complete',
            wrap: false
          })
        })
        ctx.effect(function () {
          return ctx.slots.inject('sidebar.right.tab.document', function () {
            return ctx.slots.register({
              name: 'sidebar.right.tab.document',
              key: BODY_ID,
              locale: NS
            }, OfdBody)
          })
        })
      }
    }
  }
})