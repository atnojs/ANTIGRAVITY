    (() => {
      const canvas = document.getElementById('aurora');
      if (!canvas) return;

      const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      let gl;
      try {
        gl = canvas.getContext('webgl', {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: 'low-power'
        });
      } catch (error) {
        gl = null;
      }
      if (!gl) return;

      const vertexSource = `
        attribute vec2 a_pos;
        void main() {
          gl_Position = vec4(a_pos, 0.0, 1.0);
        }
      `;

      const fragmentSource = `
        precision highp float;

        uniform vec2 u_res;
        uniform float u_time;
        uniform vec2 u_mouse;

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 5; i++) {
            value += amplitude * noise(p);
            p = rot * p * 2.02 + vec2(1.7, 9.2);
            amplitude *= 0.5;
          }
          return value;
        }

        void main() {
          vec2 res = u_res;
          vec2 p = (gl_FragCoord.xy * 2.0 - res) / min(res.x, res.y);
          p *= 1.06;
          p += u_mouse * 0.08;

          float t = u_time * 0.052;

          vec2 q = vec2(
            fbm(p * 1.16 + vec2(0.0, t * 0.70)),
            fbm(p * 1.16 + vec2(5.2, 1.3) - t * 0.50)
          );

          vec2 r = vec2(
            fbm(p * 1.04 + 1.72 * q + vec2(1.7, 9.2) + t * 0.34),
            fbm(p * 1.04 + 1.72 * q + vec2(8.3, 2.8) - t * 0.27)
          );

          float f = fbm(p * 0.94 + 1.55 * r + vec2(0.0, t * 0.12));

          float violetGlow = smoothstep(0.19, 0.95, f + 0.11 * (1.0 - abs(p.x + 0.55)));
          float cyanGlow = smoothstep(0.27, 0.93, fbm(p * 1.10 + r * 0.92 + vec2(1.8, -t * 0.42)));
          float pinkGlow = smoothstep(0.34, 0.98, fbm(p * 1.34 - q * 0.82 + vec2(-1.2, t * 0.30)));
          float limeGlow = smoothstep(0.48, 1.00, fbm(p * 1.62 + r * 0.72 + vec2(2.6, t * 0.19)));

          float sideWarm = smoothstep(1.95, 0.15, length(p - vec2(-0.85, 0.42)));
          float sideCool = smoothstep(1.90, 0.15, length(p - vec2(0.92, 0.05)));
          float sideRose = smoothstep(1.78, 0.18, length(p - vec2(1.05, -0.55)));

          vec3 ink = vec3(0.0196, 0.0235, 0.0392);
          vec3 violet = vec3(0.4863, 0.3608, 1.0000);
          vec3 cyan = vec3(0.1333, 0.8275, 0.9333);
          vec3 lime = vec3(0.6392, 1.0000, 0.0706);
          vec3 pink = vec3(1.0000, 0.3608, 0.6588);

          vec3 col = ink;
          col = mix(col, violet * 0.88, violetGlow * sideWarm * 0.88);
          col = mix(col, cyan * 0.68, cyanGlow * sideCool * 0.74);
          col = mix(col, pink * 0.70, pinkGlow * sideRose * 0.64);
          col = mix(col, lime * 0.54, limeGlow * 0.30);

          col += violet * 0.085 * violetGlow * sideWarm;
          col += cyan * 0.060 * cyanGlow * sideCool;
          col += pink * 0.070 * pinkGlow * sideRose;
          col += lime * 0.055 * limeGlow;

          float ribbon = 1.0 - smoothstep(0.0, 0.12, abs(f - 0.56));
          vec3 ribbonTint = mix(cyan, violet, smoothstep(-0.9, 0.9, p.x));
          col += ribbonTint * ribbon * 0.14;

          float keyLight = smoothstep(2.05, 0.05, length(p - vec2(-0.78, 0.38)));
          col += violet * keyLight * 0.11;

          col *= 0.92;
          float vig = smoothstep(1.80, 0.30, length(p * vec2(0.90, 0.76)));
          col *= mix(0.58, 1.0, vig);

          col += (hash(gl_FragCoord.xy * 0.731) - 0.5) * 0.010;
          gl_FragColor = vec4(max(col, 0.0), 1.0);
        }
      `;

      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vertexShader = compile(gl.VERTEX_SHADER, vertexSource);
      const fragmentShader = compile(gl.FRAGMENT_SHADER, fragmentSource);
      if (!vertexShader || !fragmentShader) return;

      const program = gl.createProgram();
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const uRes = gl.getUniformLocation(program, 'u_res');
      const uTime = gl.getUniformLocation(program, 'u_time');
      const uMouse = gl.getUniformLocation(program, 'u_mouse');

      const mouseTarget = { x: 0, y: 0 };
      const mouse = { x: 0, y: 0 };
      let raf = 0;
      let running = false;
      let lastFrame = 0;
      let startedAt = performance.now();
      let elapsed = 0;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const quality = window.innerWidth < 720 ? 0.5 : 0.65;
        const width = Math.max(1, Math.floor(canvas.clientWidth * dpr * quality));
        const height = Math.max(1, Math.floor(canvas.clientHeight * dpr * quality));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
          gl.uniform2f(uRes, width, height);
        }
      };

      const paint = (time) => {
        mouse.x += (mouseTarget.x - mouse.x) * 0.06;
        mouse.y += (mouseTarget.y - mouse.y) * 0.06;
        gl.uniform1f(uTime, time);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.classList.add('is-live');
      };

      const frame = (now) => {
        if (!running) return;
        raf = requestAnimationFrame(frame);
        if (now - lastFrame < 1000 / 30) return;
        lastFrame = now;
        elapsed = (now - startedAt) / 1000;
        paint(elapsed);
      };

      const start = () => {
        if (running || reduceQuery.matches || document.hidden) return;
        running = true;
        startedAt = performance.now() - elapsed * 1000;
        lastFrame = 0;
        raf = requestAnimationFrame(frame);
      };

      const stop = () => {
        running = false;
        cancelAnimationFrame(raf);
      };

      const paintStill = () => {
        resize();
        mouse.x = 0;
        mouse.y = 0;
        paint(19.0);
      };

      window.addEventListener('resize', () => {
        resize();
        if (reduceQuery.matches) paintStill();
      }, { passive: true });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else if (!reduceQuery.matches) start();
      });

      if (typeof reduceQuery.addEventListener === 'function') {
        reduceQuery.addEventListener('change', (event) => {
          if (event.matches) {
            stop();
            paintStill();
          } else {
            start();
          }
        });
      }

      window.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        mouseTarget.x = (event.clientX / window.innerWidth - 0.5) * 1.4;
        mouseTarget.y = (0.5 - event.clientY / window.innerHeight) * 1.4;
      }, { passive: true });

      resize();
      if (reduceQuery.matches) paintStill();
      else {
        paint(0);
        start();
      }
    })();
