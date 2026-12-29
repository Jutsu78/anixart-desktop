import {
  BilateralMean,
  ClampHighlights,
  CNNM,
  CNNSoftM,
  CNNSoftVL,
  CNNUL,
  CNNVL,
  CNNx2M,
  CNNx2UL,
  DenoiseCNNx2VL,
  DoG,
  Downscale,
  GANUUL,
  ModeA,
  ModeAA,
  ModeB,
  ModeBB,
  type Anime4KPipeline
} from 'anime4k-webgpu'
import type { Anime4KPreset, Anime4KTier } from '@shared/types/player'

export type Anime4KBackend = 'webgpu' | 'webgl2' | 'unavailable'

export interface Anime4KStatus {
  backend: Anime4KBackend
  active: boolean
}

export interface Anime4KController {
  readonly backend: Anime4KBackend
  updateConfig(preset: Anime4KPreset, tier: Anime4KTier): void
  renderOnce(): void
  resize(): void
  destroy(): void
}

export interface CreateAnime4KControllerOptions {
  video: HTMLVideoElement
  canvas: HTMLCanvasElement
  preset: Anime4KPreset
  tier: Anime4KTier
  forceWebGl2?: boolean
  onStatusChange?: (status: Anime4KStatus) => void
  onRequireWebGl2Fallback?: () => void
}

interface Dimensions {
  width: number
  height: number
}

const WEBGPU_BLIT_VERTEX_WGSL = `
struct VertexOutput {
  @builtin(position) Position : vec4<f32>,
  @location(0) fragUV : vec2<f32>,
}

@vertex
fn vert_main(@builtin(vertex_index) VertexIndex : u32) -> VertexOutput {
  const pos = array<vec2<f32>, 6>(
    vec2<f32>( 1.0,  1.0),
    vec2<f32>( 1.0, -1.0),
    vec2<f32>(-1.0, -1.0),
    vec2<f32>( 1.0,  1.0),
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(-1.0,  1.0),
  );

  const uv = array<vec2<f32>, 6>(
    vec2<f32>(1.0, 0.0),
    vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, 1.0),
    vec2<f32>(1.0, 0.0),
    vec2<f32>(0.0, 1.0),
    vec2<f32>(0.0, 0.0),
  );

  var output : VertexOutput;
  output.Position = vec4<f32>(pos[VertexIndex], 0.0, 1.0);
  output.fragUV = uv[VertexIndex];
  return output;
}
`

const WEBGPU_BLIT_FRAGMENT_WGSL = `
@group(0) @binding(0) var blitSampler : sampler;
@group(0) @binding(1) var blitTexture : texture_2d<f32>;

@fragment
fn frag_main(@location(0) fragUV : vec2<f32>) -> @location(0) vec4<f32> {
  return textureSampleBaseClampToEdge(blitTexture, blitSampler, fragUV);
}
`

const WEBGL2_VERTEX_SHADER = `#version 300 es
precision highp float;
const vec2 POSITIONS[6] = vec2[6](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2( 1.0,  1.0),
  vec2(-1.0, -1.0),
  vec2( 1.0,  1.0),
  vec2(-1.0,  1.0)
);
const vec2 UVS[6] = vec2[6](
  vec2(0.0, 0.0),
  vec2(1.0, 0.0),
  vec2(1.0, 1.0),
  vec2(0.0, 0.0),
  vec2(1.0, 1.0),
  vec2(0.0, 1.0)
);
out vec2 vUv;
void main() {
  vUv = UVS[gl_VertexID];
  gl_Position = vec4(POSITIONS[gl_VertexID], 0.0, 1.0);
}
`

const WEBGL2_FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uTexelSize;
uniform float uSharpenStrength;
uniform float uDenoiseStrength;
uniform float uLineStrength;
in vec2 vUv;
out vec4 fragColor;

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

vec3 sampleBilateral(vec2 uv, float strength) {
  vec3 center = texture(uTexture, uv).rgb;
  if (strength <= 0.001) {
    return center;
  }
  vec3 acc = center * 2.0;
  float wSum = 2.0;
  float sigma = mix(0.14, 0.06, clamp(strength, 0.0, 1.0));
  float invTwoSigmaSq = 1.0 / (2.0 * sigma * sigma);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      if (x == 0 && y == 0) {
        continue;
      }
      vec3 s = texture(uTexture, uv + vec2(float(x), float(y)) * uTexelSize).rgb;
      vec3 diff = s - center;
      float distSq = dot(diff, diff);
      float spatial = (x == 0 || y == 0) ? 1.0 : 0.7;
      float w = spatial * exp(-distSq * invTwoSigmaSq);
      acc += s * w;
      wSum += w;
    }
  }
  return mix(center, acc / wSum, clamp(strength, 0.0, 1.0));
}

void main() {
  vec3 base = sampleBilateral(vUv, uDenoiseStrength);
  vec3 n = texture(uTexture, vUv + vec2(0.0, uTexelSize.y)).rgb;
  vec3 s = texture(uTexture, vUv - vec2(0.0, uTexelSize.y)).rgb;
  vec3 e = texture(uTexture, vUv + vec2(uTexelSize.x, 0.0)).rgb;
  vec3 w = texture(uTexture, vUv - vec2(uTexelSize.x, 0.0)).rgb;
  vec3 nw = texture(uTexture, vUv + vec2(-uTexelSize.x, uTexelSize.y)).rgb;
  vec3 ne = texture(uTexture, vUv + vec2(uTexelSize.x, uTexelSize.y)).rgb;
  vec3 sw = texture(uTexture, vUv + vec2(-uTexelSize.x, -uTexelSize.y)).rgb;
  vec3 se = texture(uTexture, vUv + vec2(uTexelSize.x, -uTexelSize.y)).rgb;

  vec3 minRgb = min(min(min(n, s), min(e, w)), base);
  vec3 maxRgb = max(max(max(n, s), max(e, w)), base);
  vec3 invMax = 1.0 / max(maxRgb, vec3(0.0001));
  vec3 amp = clamp(min(minRgb, 2.0 - maxRgb) * invMax, 0.0, 1.0);
  amp = sqrt(amp);

  float peak = -1.0 / mix(8.0, 4.4, clamp(uSharpenStrength, 0.0, 1.0));
  vec3 weight = amp * peak;
  vec3 rcpWeight = 1.0 / (1.0 + 4.0 * weight);
  vec3 cas = clamp(((n + s + e + w) * weight + base) * rcpWeight, 0.0, 1.0);
  vec3 result = mix(base, cas, clamp(uSharpenStrength, 0.0, 1.0));

  if (uLineStrength > 0.001) {
    float lNw = luma(nw);
    float lN = luma(n);
    float lNe = luma(ne);
    float lW = luma(w);
    float lC = luma(base);
    float lE = luma(e);
    float lSw = luma(sw);
    float lS = luma(s);
    float lSe = luma(se);
    float gx = -lNw - 2.0 * lW - lSw + lNe + 2.0 * lE + lSe;
    float gy = -lNw - 2.0 * lN - lNe + lSw + 2.0 * lS + lSe;
    float grad = clamp(sqrt(gx * gx + gy * gy), 0.0, 1.0);
    float neighborMean = (lN + lS + lE + lW) * 0.25;
    float darkLine = clamp((neighborMean - lC) * 4.0, 0.0, 1.0) * grad;
    result = clamp(result - vec3(darkLine * uLineStrength * 0.16), 0.0, 1.0);
  }

  fragColor = vec4(result, 1.0);
}
`

function toEven(value: number): number {
  const rounded = Math.max(2, Math.round(value))
  return rounded % 2 === 0 ? rounded : rounded + 1
}

function computeTargetDimensions(
  nativeDims: Dimensions,
  canvas: HTMLCanvasElement,
  tier: Anime4KTier,
  maxTextureDimension: number
): Dimensions {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const displayW = Math.max(canvas.clientWidth || window.innerWidth || nativeDims.width, 320) * dpr
  const displayH =
    Math.max(canvas.clientHeight || window.innerHeight || nativeDims.height, 180) * dpr
  const screenScale = Math.max(
    1,
    Math.min(displayW / nativeDims.width, displayH / nativeDims.height)
  )

  let scale: number
  let capW: number
  let capH: number

  if (tier === 'light') {
    scale = Math.max(1.5, Math.min(2.0, screenScale))
    capW = Math.max(1920, Math.min(2560, Math.round(displayW)))
    capH = Math.max(1080, Math.min(1440, Math.round(displayH)))
  } else if (tier === 'optimal') {
    scale = Math.max(2.0, Math.min(2.0, screenScale))
    capW = Math.max(2560, Math.min(3840, Math.round(displayW)))
    capH = Math.max(1440, Math.min(2160, Math.round(displayH)))
  } else {
    scale = displayW >= 2800 && nativeDims.width <= 1280 ? 3.0 : 2.0
    capW = 3840
    capH = 2160
  }

  capW = Math.min(capW, maxTextureDimension)
  capH = Math.min(capH, maxTextureDimension)

  let targetW = nativeDims.width * scale
  let targetH = nativeDims.height * scale

  const downRatio = Math.min(1, capW / targetW, capH / targetH)
  targetW = Math.max(nativeDims.width, targetW * downRatio)
  targetH = Math.max(nativeDims.height, targetH * downRatio)

  const maxLimitRatio = Math.min(1, maxTextureDimension / targetW, maxTextureDimension / targetH)
  targetW *= maxLimitRatio
  targetH *= maxLimitRatio

  return {
    width: toEven(targetW),
    height: toEven(targetH)
  }
}

function createInitializedBilateralMean(
  device: GPUDevice,
  inputTexture: GPUTexture,
  intensitySigma: number,
  spatialSigma: number
): BilateralMean {
  const bilateral = new BilateralMean({ device, inputTexture })
  bilateral.updateParam('strength', intensitySigma)
  bilateral.updateParam('strength2', spatialSigma)
  return bilateral
}

function createInitializedDoG(device: GPUDevice, inputTexture: GPUTexture, strength: number): DoG {
  const dog = new DoG({ device, inputTexture })
  dog.updateParam('strength', strength)
  return dog
}

function buildWebGpuPipelines(
  device: GPUDevice,
  inputTexture: GPUTexture,
  preset: Exclude<Anime4KPreset, 'off'>,
  tier: Anime4KTier,
  nativeDimensions: Dimensions,
  targetDimensions: Dimensions
): Anime4KPipeline[] {
  const needsUpscale =
    targetDimensions.width > Math.round(nativeDimensions.width * 1.15) ||
    targetDimensions.height > Math.round(nativeDimensions.height * 1.15)

  const pipelines: Anime4KPipeline[] = []
  let currentTex = inputTexture

  const push = (pipeline: Anime4KPipeline): void => {
    pipelines.push(pipeline)
    currentTex = pipeline.getOutputTexture()
  }

  const maybeDownscale = (): void => {
    if (currentTex.width > targetDimensions.width || currentTex.height > targetDimensions.height) {
      push(new Downscale({ device, inputTexture: currentTex, targetDimensions }))
    }
  }

  if (tier === 'light') {
    push(new ClampHighlights({ device, inputTexture: currentTex }))

    if (preset === 'clarity') {
      push(new CNNM({ device, inputTexture: currentTex }))
      push(createInitializedDoG(device, currentTex, 2.2))
      if (needsUpscale) {
        push(new CNNx2M({ device, inputTexture: currentTex }))
      }
      return pipelines
    }

    if (preset === 'balance') {
      push(new CNNSoftM({ device, inputTexture: currentTex }))
      if (needsUpscale) {
        push(new CNNx2M({ device, inputTexture: currentTex }))
      }
      return pipelines
    }

    if (preset === 'denoise') {
      push(createInitializedBilateralMean(device, currentTex, 0.22, 2.0))
      if (needsUpscale) {
        push(new CNNx2M({ device, inputTexture: currentTex }))
      }
      return pipelines
    }

    if (preset === 'clarity_plus') {
      push(new CNNM({ device, inputTexture: currentTex }))
      push(createInitializedDoG(device, currentTex, 3.5))
      if (needsUpscale) {
        push(new CNNx2M({ device, inputTexture: currentTex }))
        maybeDownscale()
      }
      push(new CNNM({ device, inputTexture: currentTex }))
      return pipelines
    }

    push(new CNNSoftM({ device, inputTexture: currentTex }))
    push(createInitializedDoG(device, currentTex, 1.2))
    if (needsUpscale) {
      push(new CNNx2M({ device, inputTexture: currentTex }))
      maybeDownscale()
    }
    push(new CNNSoftM({ device, inputTexture: currentTex }))
    return pipelines
  }

  if (tier === 'optimal') {
    const descriptor = {
      device,
      inputTexture: currentTex,
      nativeDimensions,
      targetDimensions
    }

    if (preset === 'clarity') {
      push(new ModeA(descriptor))
      push(createInitializedDoG(device, currentTex, 2.8))
      return pipelines
    }

    if (preset === 'balance') {
      push(new ModeB(descriptor))
      return pipelines
    }

    if (preset === 'denoise') {
      push(new ClampHighlights({ device, inputTexture: currentTex }))
      push(createInitializedBilateralMean(device, currentTex, 0.16, 1.8))
      if (needsUpscale) {
        push(new DenoiseCNNx2VL({ device, inputTexture: currentTex }))
        maybeDownscale()
      }
      return pipelines
    }

    if (preset === 'clarity_plus') {
      push(new ModeAA(descriptor))
      push(createInitializedDoG(device, currentTex, 4.2))
      return pipelines
    }

    push(new ModeBB(descriptor))
    push(createInitializedDoG(device, currentTex, 1.6))
    return pipelines
  }

  push(new ClampHighlights({ device, inputTexture: currentTex }))

  if (preset === 'clarity') {
    push(new CNNUL({ device, inputTexture: currentTex }))
    push(createInitializedDoG(device, currentTex, 3.0))
    if (needsUpscale) {
      push(new CNNx2UL({ device, inputTexture: currentTex }))
      maybeDownscale()
    }
    return pipelines
  }

  if (preset === 'balance') {
    push(new CNNSoftVL({ device, inputTexture: currentTex }))
    if (needsUpscale) {
      push(new CNNx2UL({ device, inputTexture: currentTex }))
      maybeDownscale()
    }
    return pipelines
  }

  if (preset === 'denoise') {
    push(createInitializedBilateralMean(device, currentTex, 0.2, 2.0))
    if (needsUpscale) {
      push(new DenoiseCNNx2VL({ device, inputTexture: currentTex }))
      maybeDownscale()
      push(new CNNSoftM({ device, inputTexture: currentTex }))
    } else {
      push(new CNNSoftVL({ device, inputTexture: currentTex }))
    }
    return pipelines
  }

  if (preset === 'clarity_plus') {
    push(new GANUUL({ device, inputTexture: currentTex }))
    push(createInitializedDoG(device, currentTex, 4.0))
    if (needsUpscale) {
      push(new CNNx2UL({ device, inputTexture: currentTex }))
      maybeDownscale()
    }
    push(new CNNVL({ device, inputTexture: currentTex }))
    return pipelines
  }

  push(new CNNSoftVL({ device, inputTexture: currentTex }))
  push(createInitializedDoG(device, currentTex, 1.8))
  if (needsUpscale) {
    push(new CNNx2UL({ device, inputTexture: currentTex }))
    maybeDownscale()
  }
  push(new CNNSoftVL({ device, inputTexture: currentTex }))
  return pipelines
}

function destroyPipelineResources(
  node: unknown,
  protectedInputTexture: GPUTexture | null,
  visited = new Set<unknown>()
): void {
  if (!node || typeof node !== 'object' || visited.has(node)) {
    return
  }
  visited.add(node)

  const record = node as Record<string, unknown>

  const maybeTextureKeys = ['outputTexture', 'texture']
  for (const key of maybeTextureKeys) {
    const tex = record[key]
    if (tex && tex !== protectedInputTexture && typeof (tex as GPUTexture).destroy === 'function') {
      try {
        ;(tex as GPUTexture).destroy()
      } catch {
        continue
      }
    }
  }

  if (Array.isArray(record.textures)) {
    for (const tex of record.textures) {
      if (
        tex &&
        tex !== protectedInputTexture &&
        typeof (tex as GPUTexture).destroy === 'function'
      ) {
        try {
          ;(tex as GPUTexture).destroy()
        } catch {
          continue
        }
      }
    }
  }

  const maybeBufferKeys = ['strengthBuffer', 'strengthBuffer2', 'uniformBuffer']
  for (const key of maybeBufferKeys) {
    const buf = record[key]
    if (buf && typeof (buf as GPUBuffer).destroy === 'function') {
      try {
        ;(buf as GPUBuffer).destroy()
      } catch {
        continue
      }
    }
  }

  if (Array.isArray(record.pipelines)) {
    for (const child of record.pipelines) {
      destroyPipelineResources(child, protectedInputTexture, visited)
    }
  }
}

function getWebGl2Params(
  preset: Exclude<Anime4KPreset, 'off'>,
  tier: Anime4KTier
): { sharpen: number; denoise: number; line: number } {
  const tierScale = tier === 'light' ? 0.82 : tier === 'optimal' ? 1.0 : 1.18
  if (preset === 'clarity') {
    return {
      sharpen: Math.min(1, 0.78 * tierScale),
      denoise: 0,
      line: Math.min(1, 0.65 * tierScale)
    }
  }
  if (preset === 'balance') {
    return {
      sharpen: Math.min(1, 0.52 * tierScale),
      denoise: 0.24,
      line: Math.min(1, 0.32 * tierScale)
    }
  }
  if (preset === 'denoise') {
    return {
      sharpen: Math.min(1, 0.38 * tierScale),
      denoise: Math.min(1, 0.82 * tierScale),
      line: 0.12
    }
  }
  if (preset === 'clarity_plus') {
    return {
      sharpen: Math.min(1, 0.96 * tierScale),
      denoise: 0,
      line: Math.min(1, 0.92 * tierScale)
    }
  }
  return {
    sharpen: Math.min(1, 0.72 * tierScale),
    denoise: 0.32,
    line: Math.min(1, 0.52 * tierScale)
  }
}

function compileWebGl2Shader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) {
    return null
  }
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createNoopController(
  backend: Anime4KBackend,
  onStatusChange?: (status: Anime4KStatus) => void
): Anime4KController {
  onStatusChange?.({ backend, active: false })
  return {
    backend,
    updateConfig: () => {},
    renderOnce: () => {},
    resize: () => {},
    destroy: () => {}
  }
}

function createWebGl2Controller(options: CreateAnime4KControllerOptions): Anime4KController | null {
  const { video, canvas, onStatusChange } = options
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  })
  if (!gl) {
    return null
  }

  const vs = compileWebGl2Shader(gl, gl.VERTEX_SHADER, WEBGL2_VERTEX_SHADER)
  const fs = compileWebGl2Shader(gl, gl.FRAGMENT_SHADER, WEBGL2_FRAGMENT_SHADER)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }

  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return null
  }
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }

  const vao = gl.createVertexArray()
  const texture = gl.createTexture()
  if (!vao || !texture) {
    if (vao) gl.deleteVertexArray(vao)
    if (texture) gl.deleteTexture(texture)
    gl.deleteProgram(program)
    return null
  }

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  const uTexture = gl.getUniformLocation(program, 'uTexture')
  const uTexelSize = gl.getUniformLocation(program, 'uTexelSize')
  const uSharpenStrength = gl.getUniformLocation(program, 'uSharpenStrength')
  const uDenoiseStrength = gl.getUniformLocation(program, 'uDenoiseStrength')
  const uLineStrength = gl.getUniformLocation(program, 'uLineStrength')

  const maxTexDim = Math.min(4096, Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096)

  let preset = options.preset
  let tier = options.tier
  let destroyed = false
  let active = false
  let vfcHandle: number | null = null
  let rafHandle: number | null = null

  const emitStatus = (nextActive: boolean): void => {
    if (active !== nextActive) {
      active = nextActive
      onStatusChange?.({ backend: 'webgl2', active })
    }
  }

  onStatusChange?.({ backend: 'webgl2', active: false })

  const syncCanvasDimensions = (): boolean => {
    if (video.videoWidth <= 0 || video.videoHeight <= 0) {
      return false
    }
    const target = computeTargetDimensions(
      { width: video.videoWidth, height: video.videoHeight },
      canvas,
      tier,
      maxTexDim
    )
    if (canvas.width !== target.width || canvas.height !== target.height) {
      canvas.width = target.width
      canvas.height = target.height
    }
    return true
  }

  const renderFrame = (): void => {
    if (destroyed || preset === 'off') {
      emitStatus(false)
      return
    }
    if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
      return
    }
    if (!syncCanvasDimensions()) {
      return
    }

    try {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)

      const params = getWebGl2Params(preset, tier)
      gl.uniform1i(uTexture, 0)
      gl.uniform2f(uTexelSize, 1 / video.videoWidth, 1 / video.videoHeight)
      gl.uniform1f(uSharpenStrength, params.sharpen)
      gl.uniform1f(uDenoiseStrength, params.denoise)
      gl.uniform1f(uLineStrength, params.line)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      emitStatus(true)
    } catch {
      emitStatus(false)
    }
  }

  const cancelLoop = (): void => {
    if (vfcHandle !== null && typeof video.cancelVideoFrameCallback === 'function') {
      video.cancelVideoFrameCallback(vfcHandle)
      vfcHandle = null
    }
    if (rafHandle !== null) {
      window.cancelAnimationFrame(rafHandle)
      rafHandle = null
    }
  }

  const scheduleNextFrame = (): void => {
    if (destroyed || preset === 'off') {
      return
    }
    if (typeof video.requestVideoFrameCallback === 'function') {
      vfcHandle = video.requestVideoFrameCallback(() => {
        vfcHandle = null
        renderFrame()
        scheduleNextFrame()
      })
    } else {
      rafHandle = window.requestAnimationFrame(() => {
        rafHandle = null
        if (!video.paused) {
          renderFrame()
        }
        scheduleNextFrame()
      })
    }
  }

  const handleVideoEvent = (): void => {
    renderFrame()
  }

  video.addEventListener('loadeddata', handleVideoEvent)
  video.addEventListener('canplay', handleVideoEvent)
  video.addEventListener('seeked', handleVideoEvent)
  video.addEventListener('resize', handleVideoEvent)

  if (preset !== 'off') {
    renderFrame()
    scheduleNextFrame()
  }

  return {
    backend: 'webgl2',
    updateConfig: (nextPreset, nextTier) => {
      if (destroyed) {
        return
      }
      preset = nextPreset
      tier = nextTier
      cancelLoop()
      if (preset === 'off') {
        emitStatus(false)
        return
      }
      renderFrame()
      scheduleNextFrame()
    },
    renderOnce: () => {
      renderFrame()
    },
    resize: () => {
      if (destroyed || preset === 'off') {
        return
      }
      renderFrame()
    },
    destroy: () => {
      if (destroyed) {
        return
      }
      destroyed = true
      cancelLoop()
      video.removeEventListener('loadeddata', handleVideoEvent)
      video.removeEventListener('canplay', handleVideoEvent)
      video.removeEventListener('seeked', handleVideoEvent)
      video.removeEventListener('resize', handleVideoEvent)
      gl.deleteTexture(texture)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
      emitStatus(false)
    }
  }
}

export async function createAnime4KController(
  options: CreateAnime4KControllerOptions
): Promise<Anime4KController> {
  const { video, canvas, forceWebGl2, onStatusChange, onRequireWebGl2Fallback } = options

  let device: GPUDevice | null = null
  let gpuContext: GPUCanvasContext | null = null
  let canvasFormat: GPUTextureFormat = 'bgra8unorm'

  if (!forceWebGl2 && typeof navigator !== 'undefined' && navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter({
        powerPreference: 'high-performance'
      })
      if (adapter) {
        device = await adapter.requestDevice()
        canvasFormat = navigator.gpu.getPreferredCanvasFormat()
        gpuContext = canvas.getContext('webgpu')
      }
    } catch {
      device = null
      gpuContext = null
    }
  }

  if (!device || !gpuContext) {
    if (device) {
      try {
        device.destroy()
      } catch {
        return (
          createWebGl2Controller(options) ?? createNoopController('unavailable', onStatusChange)
        )
      }
    }
    const fallback = createWebGl2Controller(options)
    if (fallback) {
      return fallback
    }
    return createNoopController('unavailable', onStatusChange)
  }

  const gpuDevice = device
  const context = gpuContext

  context.configure({
    device: gpuDevice,
    format: canvasFormat,
    alphaMode: 'premultiplied'
  })

  const blitSampler = gpuDevice.createSampler({
    magFilter: 'linear',
    minFilter: 'linear',
    addressModeU: 'clamp-to-edge',
    addressModeV: 'clamp-to-edge'
  })

  const blitBindGroupLayout = gpuDevice.createBindGroupLayout({
    label: 'Anime4K Blit Bind Group Layout',
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} }
    ]
  })

  const blitPipeline = gpuDevice.createRenderPipeline({
    label: 'Anime4K Blit Pipeline',
    layout: gpuDevice.createPipelineLayout({
      bindGroupLayouts: [blitBindGroupLayout]
    }),
    vertex: {
      module: gpuDevice.createShaderModule({ code: WEBGPU_BLIT_VERTEX_WGSL }),
      entryPoint: 'vert_main'
    },
    fragment: {
      module: gpuDevice.createShaderModule({ code: WEBGPU_BLIT_FRAGMENT_WGSL }),
      entryPoint: 'frag_main',
      targets: [{ format: canvasFormat }]
    },
    primitive: { topology: 'triangle-list' }
  })

  const maxTextureDimension = Math.min(4096, gpuDevice.limits.maxTextureDimension2D || 4096)

  let preset = options.preset
  let tier = options.tier
  let destroyed = false
  let active = false
  let fallbackTriggered = false
  let needsValidationCheck = true
  let currentNative: Dimensions = { width: 0, height: 0 }
  let currentTarget: Dimensions = { width: 0, height: 0 }
  let inputTexture: GPUTexture | null = null
  let pipelines: Anime4KPipeline[] = []
  let blitBindGroup: GPUBindGroup | null = null
  let vfcHandle: number | null = null
  let rafHandle: number | null = null

  const emitStatus = (nextActive: boolean): void => {
    if (active !== nextActive) {
      active = nextActive
      onStatusChange?.({ backend: 'webgpu', active })
    }
  }

  onStatusChange?.({ backend: 'webgpu', active: false })

  const clearPipelines = (): void => {
    for (const p of pipelines) {
      destroyPipelineResources(p, inputTexture)
    }
    pipelines = []
    blitBindGroup = null
  }

  const clearInputTexture = (): void => {
    if (inputTexture) {
      try {
        inputTexture.destroy()
      } catch {
        inputTexture = null
      }
      inputTexture = null
    }
    currentNative = { width: 0, height: 0 }
  }

  const triggerWebGl2Fallback = (): void => {
    if (destroyed || fallbackTriggered) {
      return
    }
    fallbackTriggered = true
    emitStatus(false)
    onRequireWebGl2Fallback?.()
  }

  const ensurePipelineReady = (): boolean => {
    if (destroyed || fallbackTriggered || preset === 'off') {
      return false
    }
    const nativeW = video.videoWidth
    const nativeH = video.videoHeight
    if (nativeW <= 0 || nativeH <= 0) {
      return false
    }

    const nextTarget = computeTargetDimensions(
      { width: nativeW, height: nativeH },
      canvas,
      tier,
      maxTextureDimension
    )

    const nativeChanged = currentNative.width !== nativeW || currentNative.height !== nativeH
    const targetChanged =
      currentTarget.width !== nextTarget.width || currentTarget.height !== nextTarget.height

    if (!nativeChanged && !targetChanged && inputTexture && pipelines.length > 0 && blitBindGroup) {
      return true
    }

    clearPipelines()

    if (nativeChanged || !inputTexture) {
      clearInputTexture()
      inputTexture = gpuDevice.createTexture({
        label: 'Anime4K Video Input Texture',
        size: [nativeW, nativeH, 1],
        format: 'rgba16float',
        usage:
          GPUTextureUsage.TEXTURE_BINDING |
          GPUTextureUsage.COPY_DST |
          GPUTextureUsage.RENDER_ATTACHMENT
      })
      currentNative = { width: nativeW, height: nativeH }
    }

    currentTarget = nextTarget

    try {
      gpuDevice.pushErrorScope('validation')
      pipelines = buildWebGpuPipelines(
        gpuDevice,
        inputTexture,
        preset,
        tier,
        currentNative,
        currentTarget
      )
      const outputTexture = pipelines[pipelines.length - 1].getOutputTexture()
      const finalCanvasW = Math.min(
        maxTextureDimension,
        Math.max(nextTarget.width, outputTexture.width)
      )
      const finalCanvasH = Math.min(
        maxTextureDimension,
        Math.max(nextTarget.height, outputTexture.height)
      )
      if (canvas.width !== finalCanvasW || canvas.height !== finalCanvasH) {
        canvas.width = finalCanvasW
        canvas.height = finalCanvasH
      }
      blitBindGroup = gpuDevice.createBindGroup({
        layout: blitBindGroupLayout,
        entries: [
          { binding: 0, resource: blitSampler },
          { binding: 1, resource: outputTexture.createView() }
        ]
      })
      needsValidationCheck = true
      void gpuDevice.popErrorScope().then((validationError) => {
        if (validationError && !destroyed) {
          clearPipelines()
          triggerWebGl2Fallback()
        }
      })
      return true
    } catch {
      clearPipelines()
      triggerWebGl2Fallback()
      return false
    }
  }

  const renderFrame = (): void => {
    if (destroyed || fallbackTriggered || preset === 'off') {
      emitStatus(false)
      return
    }
    if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
      return
    }
    if (!ensurePipelineReady() || !inputTexture || !blitBindGroup) {
      return
    }

    const shouldValidatePass = needsValidationCheck
    needsValidationCheck = false

    try {
      if (shouldValidatePass) {
        gpuDevice.pushErrorScope('validation')
      }
      gpuDevice.queue.copyExternalImageToTexture({ source: video }, { texture: inputTexture }, [
        currentNative.width,
        currentNative.height
      ])
      const encoder = gpuDevice.createCommandEncoder()
      for (const pipeline of pipelines) {
        pipeline.pass(encoder)
      }
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: context.getCurrentTexture().createView(),
            clearValue: { r: 0, g: 0, b: 0, a: 1 },
            loadOp: 'clear',
            storeOp: 'store'
          }
        ]
      })
      pass.setPipeline(blitPipeline)
      pass.setBindGroup(0, blitBindGroup)
      pass.draw(6)
      pass.end()
      gpuDevice.queue.submit([encoder.finish()])
      if (shouldValidatePass) {
        void gpuDevice.popErrorScope().then((validationError) => {
          if (validationError && !destroyed) {
            clearPipelines()
            triggerWebGl2Fallback()
          }
        })
      }
      emitStatus(true)
    } catch {
      if (shouldValidatePass) {
        void gpuDevice.popErrorScope().catch(() => {})
      }
      emitStatus(false)
    }
  }

  const cancelLoop = (): void => {
    if (vfcHandle !== null && typeof video.cancelVideoFrameCallback === 'function') {
      video.cancelVideoFrameCallback(vfcHandle)
      vfcHandle = null
    }
    if (rafHandle !== null) {
      window.cancelAnimationFrame(rafHandle)
      rafHandle = null
    }
  }

  const scheduleNextFrame = (): void => {
    if (destroyed || fallbackTriggered || preset === 'off') {
      return
    }
    if (typeof video.requestVideoFrameCallback === 'function') {
      vfcHandle = video.requestVideoFrameCallback(() => {
        vfcHandle = null
        renderFrame()
        scheduleNextFrame()
      })
    } else {
      rafHandle = window.requestAnimationFrame(() => {
        rafHandle = null
        if (!video.paused) {
          renderFrame()
        }
        scheduleNextFrame()
      })
    }
  }

  const handleVideoEvent = (): void => {
    renderFrame()
  }

  video.addEventListener('loadeddata', handleVideoEvent)
  video.addEventListener('canplay', handleVideoEvent)
  video.addEventListener('seeked', handleVideoEvent)
  video.addEventListener('resize', handleVideoEvent)

  void gpuDevice.lost.then(() => {
    if (!destroyed) {
      triggerWebGl2Fallback()
    }
  })

  if (preset !== 'off') {
    renderFrame()
    scheduleNextFrame()
  }

  return {
    backend: 'webgpu',
    updateConfig: (nextPreset, nextTier) => {
      if (destroyed) {
        return
      }
      const changed = preset !== nextPreset || tier !== nextTier
      preset = nextPreset
      tier = nextTier
      cancelLoop()
      if (preset === 'off') {
        clearPipelines()
        emitStatus(false)
        return
      }
      if (changed) {
        clearPipelines()
      }
      renderFrame()
      scheduleNextFrame()
    },
    renderOnce: () => {
      renderFrame()
    },
    resize: () => {
      if (destroyed || preset === 'off') {
        return
      }
      renderFrame()
    },
    destroy: () => {
      if (destroyed) {
        return
      }
      destroyed = true
      cancelLoop()
      video.removeEventListener('loadeddata', handleVideoEvent)
      video.removeEventListener('canplay', handleVideoEvent)
      video.removeEventListener('seeked', handleVideoEvent)
      video.removeEventListener('resize', handleVideoEvent)
      clearPipelines()
      clearInputTexture()
      try {
        context.unconfigure()
      } catch {
        emitStatus(false)
      }
      try {
        gpuDevice.destroy()
      } catch {
        emitStatus(false)
      }
      emitStatus(false)
    }
  }
}
