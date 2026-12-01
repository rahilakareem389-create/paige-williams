/* Keynotes portrait: scroll-velocity bend + soft parallax (WebGL, no libraries).
   Usage: <div data-gl data-gl-bend="1" data-gl-parallax="0.08"><img ...></div>
   Falls back to the plain <img> when WebGL is missing or reduced motion is on. */
(function () {
  var MAX_BEND = 70;          // px, strongest bend at the image centre
  var STRENGTH = 3;           // how much scroll speed turns into bend
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var VS = [
    'attribute vec2 aPos;',
    'uniform vec2 uSize;     // drawn image size in px',
    'uniform vec2 uCanvas;   // canvas size in px',
    'uniform float uPad;',
    'uniform float uBend;',
    'varying vec2 vUv;',
    'void main(){',
    '  vUv = aPos;',
    '  vec2 p = vec2(aPos.x * uSize.x, uPad + aPos.y * uSize.y);',
    '  p.y += sin(aPos.x * 3.14159265) * uBend;',
    '  vec2 clip = p / uCanvas * 2.0 - 1.0;',
    '  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'uniform sampler2D uTex;',
    'varying vec2 vUv;',
    'void main(){ gl_FragColor = texture2D(uTex, vUv); }'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }

  function setup(wrap) {
    var img = wrap.querySelector('img');
    var canvas = document.createElement('canvas');
    canvas.className = 'pw-gl-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    var gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
    if (!gl || !img) return;

    var vs = compile(gl, gl.VERTEX_SHADER, VS), fs = compile(gl, gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    // Subdivided plane (needed so the middle can curve)
    var SEG = 40, verts = [];
    for (var i = 0; i < SEG; i++) {
      var x0 = i / SEG, x1 = (i + 1) / SEG;
      for (var j = 0; j < SEG; j++) {
        var y0 = j / SEG, y1 = (j + 1) / SEG;
        verts.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
      }
    }
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uSize', 'uCanvas', 'uPad', 'uBend', 'uTex'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    var tex = gl.createTexture();
    var bendScale = parseFloat(wrap.getAttribute('data-gl-bend') || '1');
    var parallax = parseFloat(wrap.getAttribute('data-gl-parallax') || '0');
    var dpr = 1, W = 0, H = 0, pad = MAX_BEND + 10, ready = false;

    function upload() {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      ready = true;
      wrap.classList.add('gl-ready');
      resize(); draw(0);
    }

    // Size canvas to the area the <img> actually paints (object-fit: contain, bottom aligned)
    function resize() {
      var r = img.getBoundingClientRect();
      var ar = img.naturalWidth / img.naturalHeight;
      W = r.width; H = r.width / ar;
      if (H > r.height) { H = r.height; W = H * ar; }
      var left = img.offsetLeft + (r.width - W) / 2;
      var top = img.offsetTop + (r.height - H);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = W + 'px';
      canvas.style.height = (H + pad * 2) + 'px';
      canvas.style.left = left + 'px';
      canvas.style.top = (top - pad) + 'px';
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round((H + pad * 2) * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function draw(bend) {
      if (!ready) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uSize, W, H);
      gl.uniform2f(U.uCanvas, W, H + pad * 2);
      gl.uniform1f(U.uPad, pad);
      gl.uniform1f(U.uBend, bend);
      gl.uniform1i(U.uTex, 0);
      gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2);
    }

    wrap.appendChild(canvas);
    if (img.complete && img.naturalWidth) upload(); else img.addEventListener('load', upload);
    window.addEventListener('resize', function () { if (ready) { resize(); draw(bend); } });

    // Scroll velocity -> bend, eased back to 0 when scrolling stops
    var lastY = window.scrollY, vel = 0, bend = 0, inView = false, raf = 0;
    new IntersectionObserver(function (e) {
      inView = e[0].isIntersecting;
      if (inView) loop();
    }, { rootMargin: '120px' }).observe(wrap);

    function loop() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function tick() {
        var y = window.scrollY, d = y - lastY; lastY = y;
        vel += (d - vel) * 0.18;
        var target = Math.max(-MAX_BEND, Math.min(MAX_BEND, -vel * STRENGTH * bendScale));
        bend += (target - bend) * 0.12;
        if (Math.abs(bend) < 0.05 && Math.abs(vel) < 0.05) bend = 0;
        draw(bend);
        if (parallax) {
          var r = wrap.parentNode.getBoundingClientRect();
          var off = (r.top + r.height / 2 - innerHeight / 2) * parallax;
          wrap.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
        }
        if (inView) raf = requestAnimationFrame(tick);
      });
    }
  }

  function init() { document.querySelectorAll('[data-gl]').forEach(setup); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
