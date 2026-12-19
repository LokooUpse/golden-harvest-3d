// Селективный постобработчик Bloom на базе Three.js RenderPipeline + MRT (emissive pass).
// Светится только огонь пекарни, золотые колосья, маяк Золотого сектора и росчерк косы — без повторного рендера сцены!
// При неподдерживаемом GPU или Legacy WebGL автоматически и бесшовно откатывается на обычный renderer.render().

export class SelectiveBloomPipeline {
  constructor(rendererCtx, scene, camera) {
    this.rendererCtx = rendererCtx;
    this.scene = scene;
    this.camera = camera;
    this.enabled = false;
    this.supported = false;
    this.pipeline = null;
    this._failed = false;

    this._tryInit();
  }

  _tryInit() {
    // MRT Selective Bloom стабильно работает на нативном WebGPU; на forceWebGL (WebGL2) отключаем во избежание пустого кадра
    if (!this.rendererCtx?.isWebGPU || !this.rendererCtx.webgpuMod || !this.rendererCtx.tslMod) {
      return;
    }
    try {
      const PipelineCtor = this.rendererCtx.webgpuMod.RenderPipeline || this.rendererCtx.webgpuMod.PostProcessing;
      const { pass, mrt, output, emissive, vec2, float } = this.rendererCtx.tslMod;
      if (!PipelineCtor || !pass || !mrt || !output || !emissive) return;

      const scenePass = pass(this.scene, this.camera);
      scenePass.setMRT(mrt({ output, emissive }));

      const colorTex = scenePass.getTextureNode('output');
      const emTex = scenePass.getTextureNode('emissive');

      // Лёгкий 5-точечный селективный TSL-блюр по буферу emissive (быстрый на мобильных WebGPU!)
      const uvNode = emTex.uvNode;
      let glow = emTex;
      if (uvNode && typeof emTex.sample === 'function') {
        const off = 0.0045;
        const s1 = emTex.sample(uvNode.add(vec2(off, 0.0)));
        const s2 = emTex.sample(uvNode.add(vec2(-off, 0.0)));
        const s3 = emTex.sample(uvNode.add(vec2(0.0, off)));
        const s4 = emTex.sample(uvNode.add(vec2(0.0, -off)));
        const s5 = emTex.sample(uvNode.add(vec2(off * 0.7, off * 0.7)));
        const s6 = emTex.sample(uvNode.add(vec2(-off * 0.7, -off * 0.7)));
        glow = emTex.mul(0.32).add(s1.add(s2).add(s3).add(s4).mul(0.12)).add(s5.add(s6).mul(0.10));
      }

      const pipeline = new PipelineCtor(this.rendererCtx.renderer);
      pipeline.outputNode = colorTex.add(glow.mul(float(0.65)));

      this.pipeline = pipeline;
      this.supported = true;
    } catch (err) {
      console.warn('[PostFX] MRT Selective Bloom недоступен, используем стандартный рендер:', err?.message || err);
      this.supported = false;
      this.pipeline = null;
    }
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag) && this.supported && !this._failed;
  }

  render(onError = null) {
    if (this.enabled && this.pipeline && !this._failed) {
      try {
        this.pipeline.render();
        return true;
      } catch (err) {
        console.warn('[PostFX] Runtime fallback на стандартный рендер:', err?.message || err);
        this._failed = true;
        this.enabled = false;
      }
    }
    try {
      this.rendererCtx.renderer.render(this.scene, this.camera);
      return true;
    } catch (err) {
      if (!this._renderErrReported) {
        this._renderErrReported = true;
        console.error('[PostFX] Ошибка рендера кадра:', err);
        onError?.(err);
      }
      return false;
    }
  }

  dispose() {
    try {
      this.pipeline?.dispose?.();
    } catch (_) {}
    this.pipeline = null;
  }
}
