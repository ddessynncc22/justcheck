import { useEffect, useRef } from 'react';

const vertexSrc = `attribute vec2 a_position;
varying vec2 v_texCoord;
void main() {
  v_texCoord = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const fragmentSrc = `precision highp float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
varying vec2 v_texCoord;

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

void main() {
    vec2 uv = v_texCoord;
    vec2 pos = uv * u_resolution.xy / max(u_resolution.x, u_resolution.y);
    vec3 color1 = vec3(0.04, 0.05, 0.1);
    vec3 color2 = vec3(0.08, 0.1, 0.2);
    vec3 finalColor = mix(color1, color2, uv.y);
    float stars = 0.0;
    vec2 st1 = pos * 50.0;
    vec2 id1 = floor(st1);
    float n1 = hash(id1);
    if (n1 > 0.98) {
        float blink = 0.5 + 0.5 * sin(u_time * 2.0 + n1 * 10.0);
        stars += blink * (1.0 - length(fract(st1) - 0.5) * 4.0);
    }
    vec2 st2 = pos * 25.0;
    vec2 id2 = floor(st2);
    float n2 = hash(id2);
    if (n2 > 0.99) {
        float blink = 0.5 + 0.5 * sin(u_time * 1.5 + n2 * 20.0);
        stars += blink * (1.0 - length(fract(st2) - 0.5) * 3.0);
    }
    vec2 st3 = pos * 10.0;
    vec2 id3 = floor(st3);
    float n3 = hash(id3);
    if (n3 > 0.995) {
        float blink = 0.5 + 0.5 * sin(u_time * 3.0 + n3 * 5.0);
        stars += blink * (1.0 - length(fract(st3) - 0.5) * 2.0);
    }
    finalColor += clamp(stars, 0.0, 1.0) * 0.8;
    gl_FragColor = vec4(finalColor, 1.0);
}`;

const StarfieldShader = ({ className, opacity = 1 }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return;

    const syncSize = () => {
      const w = canvas.clientWidth || 1280;
      const h = canvas.clientHeight || 720;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(syncSize).observe(canvas);
    }
    syncSize();

    const createShader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, createShader(gl.VERTEX_SHADER, vertexSrc));
    gl.attachShader(prog, createShader(gl.FRAGMENT_SHADER, fragmentSrc));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const pos = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_resolution');

    let mouse = { x: canvas.width / 2, y: canvas.height / 2 };
    window.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = 1.0 - (event.clientY - rect.top) / rect.height;
        mouse.x = nx * canvas.width;
        mouse.y = ny * canvas.height;
      }
    });

    let animId;
    const render = (t) => {
      if (typeof ResizeObserver === 'undefined') syncSize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (uTime) gl.uniform1f(uTime, t * 0.001);
      if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);

    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%', opacity }}
    />
  );
};

export default StarfieldShader;
