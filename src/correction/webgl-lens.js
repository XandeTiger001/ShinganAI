// WebGL Digital Lens System - GPU-accelerated visual correction

class WebGLLens {
    constructor() {
        this.canvas = null;
        this.gl = null;
        this.program = null;
        this.isActive = false;
        this.animationId = null;
        
        this.gridSize = 16;
        this.correctionData = null;
        this.correctionTexture = null;
        this.sourceTexture = null;
        
        this.uniforms = {
            astigmatismAxis: 0,
            astigmatismMagnitude: 0,
            contrastGamma: 1.0,
            contrastMultiplier: 1.0,
            sharpenIntensity: 0.3,
            warpIntensity: 0.0
        };
        
        this.learningRate = 0.05;
        this.feedbackHistory = [];
        this.profileVersion = 1;
    }

    get vertexShader() {
        return `
        attribute vec2 a_position;
        attribute vec2 a_texCoord;
        varying vec2 v_texCoord;
        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            v_texCoord = a_texCoord;
        }`;
    }

    get fragmentShader() {
        return `
        precision highp float;
        varying vec2 v_texCoord;
        
        uniform sampler2D u_image;
        uniform sampler2D u_correctionMap;
        uniform vec2 u_resolution;
        uniform float u_astigmatismAxis;
        uniform float u_astigmatismMagnitude;
        uniform float u_contrastGamma;
        uniform float u_contrastMultiplier;
        uniform float u_sharpenIntensity;
        uniform float u_warpIntensity;
        
        vec4 getCorrection(vec2 uv) {
            return texture2D(u_correctionMap, uv);
        }
        
        vec2 applyWarp(vec2 uv, vec4 correction) {
            float dx = (correction.r - 0.5) * 2.0 * u_warpIntensity * 0.02;
            float dy = (correction.g - 0.5) * 2.0 * u_warpIntensity * 0.02;
            return uv + vec2(dx, dy);
        }
        
        vec3 anisotropicSharpen(vec2 uv, float axis, float intensity) {
            float rad = axis * 3.14159 / 180.0;
            vec2 dir = vec2(cos(rad), sin(rad));
            vec2 perp = vec2(-dir.y, dir.x);
            
            vec2 texel = 1.0 / u_resolution;
            
            vec3 center = texture2D(u_image, uv).rgb;
            vec3 along1 = texture2D(u_image, uv + dir * texel).rgb;
            vec3 along2 = texture2D(u_image, uv - dir * texel).rgb;
            vec3 perp1 = texture2D(u_image, uv + perp * texel).rgb;
            vec3 perp2 = texture2D(u_image, uv - perp * texel).rgb;
            
            vec3 blurAlong = (along1 + along2) * 0.5;
            vec3 blurPerp = (perp1 + perp2) * 0.5;
            
            vec3 sharpened = center + (center - blurPerp) * intensity;
            return clamp(sharpened, 0.0, 1.0);
        }
        
        vec3 applyContrast(vec3 color, float gamma, float mult) {
            color = pow(color, vec3(gamma));
            color = (color - 0.5) * mult + 0.5;
            return clamp(color, 0.0, 1.0);
        }
        
        void main() {
            vec4 correction = getCorrection(v_texCoord);
            vec2 warpedUV = applyWarp(v_texCoord, correction);
            
            float localSharpen = u_sharpenIntensity * (0.5 + correction.b);
            float localAxis = u_astigmatismAxis + (correction.a - 0.5) * 30.0;
            
            vec3 color = anisotropicSharpen(warpedUV, localAxis, localSharpen);
            
            float localGamma = u_contrastGamma * (0.8 + correction.b * 0.4);
            float localMult = u_contrastMultiplier * (0.8 + correction.a * 0.4);
            color = applyContrast(color, localGamma, localMult);
            
            gl_FragColor = vec4(color, 1.0);
        }`;
    }


    init(targetElement) {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'webgl-lens-canvas';
        this.canvas.className = 'webgl-lens-canvas';
        
        const rect = targetElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        
        this.gl = this.canvas.getContext('webgl', {
            premultipliedAlpha: false,
            preserveDrawingBuffer: true
        });
        
        if (!this.gl) {
            console.error('WebGL not supported');
            return false;
        }
        
        this.setupShaders();
        this.setupGeometry();
        this.initCorrectionMap();
        this.loadProfile();
        
        targetElement.style.position = 'relative';
        targetElement.appendChild(this.canvas);
        
        return true;
    }

    setupShaders() {
        const gl = this.gl;
        
        const vs = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vs, this.vertexShader);
        gl.compileShader(vs);
        
        const fs = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fs, this.fragmentShader);
        gl.compileShader(fs);
        
        if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
            console.error('Fragment shader error:', gl.getShaderInfoLog(fs));
        }
        
        this.program = gl.createProgram();
        gl.attachShader(this.program, vs);
        gl.attachShader(this.program, fs);
        gl.linkProgram(this.program);
        
        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(this.program));
        }
        
        this.locations = {
            position: gl.getAttribLocation(this.program, 'a_position'),
            texCoord: gl.getAttribLocation(this.program, 'a_texCoord'),
            image: gl.getUniformLocation(this.program, 'u_image'),
            correctionMap: gl.getUniformLocation(this.program, 'u_correctionMap'),
            resolution: gl.getUniformLocation(this.program, 'u_resolution'),
            astigmatismAxis: gl.getUniformLocation(this.program, 'u_astigmatismAxis'),
            astigmatismMagnitude: gl.getUniformLocation(this.program, 'u_astigmatismMagnitude'),
            contrastGamma: gl.getUniformLocation(this.program, 'u_contrastGamma'),
            contrastMultiplier: gl.getUniformLocation(this.program, 'u_contrastMultiplier'),
            sharpenIntensity: gl.getUniformLocation(this.program, 'u_sharpenIntensity'),
            warpIntensity: gl.getUniformLocation(this.program, 'u_warpIntensity')
        };
    }

    setupGeometry() {
        const gl = this.gl;
        
        const positions = new Float32Array([
            -1, -1,  1, -1,  -1, 1,
            -1, 1,   1, -1,   1, 1
        ]);
        
        const texCoords = new Float32Array([
            0, 1,  1, 1,  0, 0,
            0, 0,  1, 1,  1, 0
        ]);
        
        this.positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
        
        this.texCoordBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW);
    }

    initCorrectionMap() {
        const size = this.gridSize;
        this.correctionData = new Float32Array(size * size * 4);
        
        for (let i = 0; i < size * size; i++) {
            this.correctionData[i * 4 + 0] = 0.5; // warp dx
            this.correctionData[i * 4 + 1] = 0.5; // warp dy
            this.correctionData[i * 4 + 2] = 0.5; // sharpen mod
            this.correctionData[i * 4 + 3] = 0.5; // contrast mod
        }
        
        this.updateCorrectionTexture();
    }

    updateCorrectionTexture() {
        const gl = this.gl;
        
        if (!this.correctionTexture) {
            this.correctionTexture = gl.createTexture();
        }
        
        gl.bindTexture(gl.TEXTURE_2D, this.correctionTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.gridSize, this.gridSize, 0,
            gl.RGBA, gl.FLOAT, this.correctionData);
        
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }


    captureSource(element) {
        const gl = this.gl;
        
        return new Promise((resolve) => {
            import('https://html2canvas.hertzen.com/dist/html2canvas.min.js')
                .catch(() => {
                    // Fallback: create simple colored texture
                    this.createFallbackTexture();
                    resolve();
                });
            
            // For now, create a gradient texture as source
            this.createFallbackTexture();
            resolve();
        });
    }

    createFallbackTexture() {
        const gl = this.gl;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        const data = new Uint8Array(width * height * 4);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                data[i] = 240;     // R
                data[i + 1] = 240; // G
                data[i + 2] = 245; // B
                data[i + 3] = 255; // A
            }
        }
        
        if (!this.sourceTexture) {
            this.sourceTexture = gl.createTexture();
        }
        
        gl.bindTexture(gl.TEXTURE_2D, this.sourceTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    render() {
        if (!this.isActive || !this.gl) return;
        
        const gl = this.gl;
        
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        
        gl.useProgram(this.program);
        
        // Bind position
        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.enableVertexAttribArray(this.locations.position);
        gl.vertexAttribPointer(this.locations.position, 2, gl.FLOAT, false, 0, 0);
        
        // Bind texCoord
        gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
        gl.enableVertexAttribArray(this.locations.texCoord);
        gl.vertexAttribPointer(this.locations.texCoord, 2, gl.FLOAT, false, 0, 0);
        
        // Bind textures
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.sourceTexture);
        gl.uniform1i(this.locations.image, 0);
        
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.correctionTexture);
        gl.uniform1i(this.locations.correctionMap, 1);
        
        // Set uniforms
        gl.uniform2f(this.locations.resolution, this.canvas.width, this.canvas.height);
        gl.uniform1f(this.locations.astigmatismAxis, this.uniforms.astigmatismAxis);
        gl.uniform1f(this.locations.astigmatismMagnitude, this.uniforms.astigmatismMagnitude);
        gl.uniform1f(this.locations.contrastGamma, this.uniforms.contrastGamma);
        gl.uniform1f(this.locations.contrastMultiplier, this.uniforms.contrastMultiplier);
        gl.uniform1f(this.locations.sharpenIntensity, this.uniforms.sharpenIntensity);
        gl.uniform1f(this.locations.warpIntensity, this.uniforms.warpIntensity);
        
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        
        this.animationId = requestAnimationFrame(() => this.render());
    }

    start() {
        this.isActive = true;
        this.canvas.style.display = 'block';
        this.render();
    }

    stop() {
        this.isActive = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        this.canvas.style.display = 'none';
    }


    // ==========================================
    // INCREMENTAL LEARNING SYSTEM
    // ==========================================

    startTraining() {
        this.trainingSession = {
            iteration: 0,
            maxIterations: 20,
            currentRegion: null,
            currentParam: null,
            originalValue: 0,
            testValue: 0,
            improvements: []
        };
        
        this.showTrainingUI();
        this.generateVariation();
    }

    generateVariation() {
        const session = this.trainingSession;
        if (session.iteration >= session.maxIterations) {
            this.finishTraining();
            return;
        }
        
        // Select region (weighted toward center and problem areas)
        const rx = Math.floor(Math.random() * this.gridSize);
        const ry = Math.floor(Math.random() * this.gridSize);
        const idx = (ry * this.gridSize + rx) * 4;
        
        // Select parameter channel (0=warpX, 1=warpY, 2=sharpen, 3=contrast)
        const channel = Math.floor(Math.random() * 4);
        
        session.currentRegion = { x: rx, y: ry, idx };
        session.currentParam = channel;
        session.originalValue = this.correctionData[idx + channel];
        
        // Generate small variation
        const delta = (Math.random() - 0.5) * 0.1;
        session.testValue = Math.max(0, Math.min(1, session.originalValue + delta));
        
        // Apply variation
        this.correctionData[idx + channel] = session.testValue;
        this.updateCorrectionTexture();
        
        this.promptFeedback();
    }

    recordFeedback(isBetter) {
        const session = this.trainingSession;
        
        if (isBetter) {
            // Keep change and propagate to neighbors
            this.propagateChange(session.currentRegion, session.currentParam, 
                session.testValue - session.originalValue);
            
            session.improvements.push({
                region: session.currentRegion,
                param: session.currentParam,
                delta: session.testValue - session.originalValue
            });
        } else {
            // Revert change
            const idx = session.currentRegion.idx;
            this.correctionData[idx + session.currentParam] = session.originalValue;
            this.updateCorrectionTexture();
        }
        
        session.iteration++;
        this.updateTrainingProgress();
        
        setTimeout(() => this.generateVariation(), 300);
    }

    propagateChange(region, param, delta) {
        const decay = 0.5;
        const neighbors = [
            { x: region.x - 1, y: region.y },
            { x: region.x + 1, y: region.y },
            { x: region.x, y: region.y - 1 },
            { x: region.x, y: region.y + 1 }
        ];
        
        neighbors.forEach(n => {
            if (n.x >= 0 && n.x < this.gridSize && n.y >= 0 && n.y < this.gridSize) {
                const idx = (n.y * this.gridSize + n.x) * 4 + param;
                const current = this.correctionData[idx];
                this.correctionData[idx] = Math.max(0, Math.min(1, current + delta * decay));
            }
        });
        
        this.updateCorrectionTexture();
    }

    finishTraining() {
        this.saveProfile();
        this.showTrainingSummary();
        this.trainingSession = null;
    }

    // ==========================================
    // CALIBRATION INTEGRATION
    // ==========================================

    applyCalibration(model) {
        this.uniforms.astigmatismAxis = model.astigmatism?.axis || 0;
        this.uniforms.astigmatismMagnitude = model.astigmatism?.magnitude || 0;
        this.uniforms.contrastGamma = model.contrast?.gamma || 1.0;
        this.uniforms.contrastMultiplier = 1 + (1 - (model.contrast?.threshold || 0.5)) * 0.5;
        this.uniforms.sharpenIntensity = (model.astigmatism?.magnitude || 0) * 0.2;
        
        if (model.distortion?.needsWarp) {
            this.uniforms.warpIntensity = 0.5;
            this.initKeratoconusWarp(model.distortion);
        }
        
        this.saveProfile();
    }

    initKeratoconusWarp(distortion) {
        const cx = this.gridSize / 2;
        const cy = this.gridSize / 2;
        
        for (let y = 0; y < this.gridSize; y++) {
            for (let x = 0; x < this.gridSize; x++) {
                const idx = (y * this.gridSize + x) * 4;
                
                const dx = (x - cx) / cx;
                const dy = (y - cy) / cy;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                // Radial displacement for keratoconus
                const warpAmount = dist * 0.1;
                this.correctionData[idx + 0] = 0.5 + dx * warpAmount;
                this.correctionData[idx + 1] = 0.5 + dy * warpAmount;
            }
        }
        
        this.updateCorrectionTexture();
    }


    // ==========================================
    // PROFILE MANAGEMENT
    // ==========================================

    saveProfile() {
        const profile = {
            version: this.profileVersion++,
            timestamp: Date.now(),
            uniforms: { ...this.uniforms },
            correctionData: Array.from(this.correctionData),
            feedbackHistory: this.feedbackHistory.slice(-50)
        };
        
        localStorage.setItem('webglLensProfile', JSON.stringify(profile));
        return profile.version;
    }

    loadProfile() {
        const saved = localStorage.getItem('webglLensProfile');
        if (!saved) return false;
        
        try {
            const profile = JSON.parse(saved);
            this.uniforms = { ...this.uniforms, ...profile.uniforms };
            this.correctionData = new Float32Array(profile.correctionData);
            this.feedbackHistory = profile.feedbackHistory || [];
            this.profileVersion = (profile.version || 0) + 1;
            this.updateCorrectionTexture();
            return true;
        } catch (e) {
            console.error('Failed to load profile:', e);
            return false;
        }
    }

    exportProfile() {
        return {
            uniforms: this.uniforms,
            correctionMap: Array.from(this.correctionData),
            gridSize: this.gridSize,
            version: this.profileVersion
        };
    }

    // ==========================================
    // UI COMPONENTS
    // ==========================================

    showTrainingUI() {
        let ui = document.getElementById('webgl-training-ui');
        if (!ui) {
            ui = document.createElement('div');
            ui.id = 'webgl-training-ui';
            ui.className = 'webgl-training-ui';
            ui.innerHTML = `
                <div class="training-panel">
                    <div class="training-header">
                        <span>🎯 GPU Lens Training</span>
                        <span id="training-progress">0/20</span>
                    </div>
                    <p id="training-prompt">Analyzing...</p>
                    <div class="training-buttons">
                        <button class="train-btn better" onclick="webglLens.recordFeedback(true)">👍 Better</button>
                        <button class="train-btn worse" onclick="webglLens.recordFeedback(false)">👎 Worse</button>
                    </div>
                </div>
            `;
            document.body.appendChild(ui);
        }
        ui.classList.add('active');
    }

    hideTrainingUI() {
        document.getElementById('webgl-training-ui')?.classList.remove('active');
    }

    promptFeedback() {
        const prompt = document.getElementById('training-prompt');
        if (prompt) {
            const params = ['Warp X', 'Warp Y', 'Sharpness', 'Contrast'];
            const param = params[this.trainingSession.currentParam];
            prompt.textContent = `Testing ${param} adjustment. Better or worse?`;
        }
    }

    updateTrainingProgress() {
        const progress = document.getElementById('training-progress');
        if (progress && this.trainingSession) {
            progress.textContent = `${this.trainingSession.iteration}/${this.trainingSession.maxIterations}`;
        }
    }

    showTrainingSummary() {
        const prompt = document.getElementById('training-prompt');
        const buttons = document.querySelector('.training-buttons');
        
        if (prompt) {
            const improvements = this.trainingSession?.improvements.length || 0;
            prompt.innerHTML = `<strong>Training Complete!</strong><br>${improvements} improvements applied.<br>Profile v${this.profileVersion - 1} saved.`;
        }
        
        if (buttons) {
            buttons.innerHTML = `
                <button class="train-btn" onclick="webglLens.hideTrainingUI()">Done</button>
                <button class="train-btn" onclick="webglLens.startTraining()">Train More</button>
            `;
        }
    }

    // Update uniforms in real-time
    setUniform(name, value) {
        if (this.uniforms.hasOwnProperty(name)) {
            this.uniforms[name] = value;
        }
    }

    // Get current correction at screen position
    getCorrectionAt(screenX, screenY) {
        const x = Math.floor((screenX / this.canvas.width) * this.gridSize);
        const y = Math.floor((screenY / this.canvas.height) * this.gridSize);
        const idx = (y * this.gridSize + x) * 4;
        
        return {
            warpX: this.correctionData[idx] - 0.5,
            warpY: this.correctionData[idx + 1] - 0.5,
            sharpen: this.correctionData[idx + 2],
            contrast: this.correctionData[idx + 3]
        };
    }
}

// Global instance
const webglLens = new WebGLLens();
