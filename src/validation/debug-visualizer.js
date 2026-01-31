// Debug Visualizer - "See as the system sees" mode

class DebugVisualizer {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.isActive = false;
        this.mode = 'correction';
    }

    init() {
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'debug-visualizer';
        this.canvas.className = 'debug-visualizer';
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());
        document.body.appendChild(this.canvas);
        this.createControls();
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createControls() {
        const controls = document.createElement('div');
        controls.id = 'debug-controls';
        controls.className = 'debug-controls';
        controls.innerHTML = `
            <div class="debug-title">🔬 Debug View</div>
            <div class="debug-modes">
                <button class="debug-mode-btn active" data-mode="correction">Correction</button>
                <button class="debug-mode-btn" data-mode="warp">Warp</button>
                <button class="debug-mode-btn" data-mode="axis">Axis</button>
                <button class="debug-mode-btn" data-mode="grid">Grid</button>
            </div>
            <div class="debug-legend" id="debug-legend"></div>
            <div class="debug-stats" id="debug-stats"></div>
            <button class="debug-close" onclick="debugVisualizer.hide()">Close</button>
        `;
        document.body.appendChild(controls);
        
        controls.querySelectorAll('.debug-mode-btn').forEach(btn => {
            btn.onclick = () => {
                controls.querySelectorAll('.debug-mode-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.mode = btn.dataset.mode;
            };
        });
    }

    show(mode) {
        if (!this.canvas) {
            this.init();
        }
        
        if (mode) {
            this.mode = mode;
        }
        
        this.isActive = true;
        if (this.canvas) this.canvas.style.display = 'block';
        const ctrl = document.getElementById('debug-controls');
        if (ctrl) ctrl.style.display = 'block';
        
        // Update active button
        const buttons = document.querySelectorAll('.debug-mode-btn');
        buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === this.mode);
        });
        
        this.loop();
    }

    hide() {
        this.isActive = false;
        if (this.canvas) this.canvas.style.display = 'none';
        const ctrl = document.getElementById('debug-controls');
        if (ctrl) ctrl.style.display = 'none';
    }

    toggle() {
        this.isActive ? this.hide() : this.show();
    }

    loop() {
        if (!this.isActive) return;
        this.render();
        requestAnimationFrame(() => this.loop());
    }

    render() {
        if (!this.ctx) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (this.mode === 'correction') this.renderCorrection();
        else if (this.mode === 'warp') this.renderWarp();
        else if (this.mode === 'axis') this.renderAxis();
        else if (this.mode === 'grid') this.renderGrid();
    }


    renderCorrection() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        
        let data = null, gridSize = 16;
        if (typeof webglLens !== 'undefined' && webglLens.correctionData) {
            data = webglLens.correctionData;
            gridSize = webglLens.gridSize;
        }
        
        if (!data) {
            ctx.fillStyle = '#888';
            ctx.fillText('No data', w/2, h/2);
            return;
        }
        
        const cw = w / gridSize, ch = h / gridSize;
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                const i = (y * gridSize + x) * 4;
                const r = Math.floor(Math.abs(data[i] - 0.5) * 510);
                const g = Math.floor(data[i+2] * 255);
                const b = Math.floor(data[i+3] * 255);
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(x * cw, y * ch, cw - 1, ch - 1);
            }
        }
    }

    renderWarp() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        
        let data = null, gridSize = 16;
        if (typeof webglLens !== 'undefined' && webglLens.correctionData) {
            data = webglLens.correctionData;
            gridSize = webglLens.gridSize;
        }
        if (!data) return;
        
        const cw = w / gridSize, ch = h / gridSize;
        ctx.lineWidth = 2;
        
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                const i = (y * gridSize + x) * 4;
                const wx = (data[i] - 0.5) * 2;
                const wy = (data[i+1] - 0.5) * 2;
                const cx = x * cw + cw/2;
                const cy = y * ch + ch/2;
                const mag = Math.sqrt(wx*wx + wy*wy);
                
                ctx.strokeStyle = `hsl(${120 - mag * 120}, 100%, 50%)`;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + wx * 25, cy + wy * 25);
                ctx.stroke();
            }
        }
    }

    renderAxis() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const cx = w/2, cy = h/2;
        const r = Math.min(w, h) * 0.3;
        
        let axis = 0;
        if (typeof eyeModel !== 'undefined') axis = eyeModel.correction.astigmatismAxis;
        else if (typeof webglLens !== 'undefined') axis = webglLens.uniforms.astigmatismAxis;
        
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        
        for (let a = 0; a < 180; a += 30) {
            const rad = a * Math.PI / 180;
            const isMain = Math.abs(a - axis) < 15;
            ctx.strokeStyle = isMain ? '#ff00ff' : '#666';
            ctx.lineWidth = isMain ? 4 : 1;
            ctx.beginPath();
            ctx.moveTo(cx - Math.cos(rad)*r, cy - Math.sin(rad)*r);
            ctx.lineTo(cx + Math.cos(rad)*r, cy + Math.sin(rad)*r);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#fff';
        ctx.font = '16px sans-serif';
        ctx.fillText('Axis: ' + axis.toFixed(1) + '°', 20, 30);
    }

    renderGrid() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        
        if (typeof adaptiveGrid === 'undefined') {
            ctx.fillStyle = '#888';
            ctx.fillText('No grid', w/2, h/2);
            return;
        }
        
        const leaves = adaptiveGrid.getLeafNodes();
        const colors = ['#ff000066', '#ff880066', '#ffff0066', '#00ff0066'];
        
        leaves.forEach(node => {
            ctx.fillStyle = colors[Math.min(node.depth, 3)];
            ctx.fillRect(node.x * w, node.y * h, node.size * w, node.size * h);
            ctx.strokeStyle = '#fff6';
            ctx.strokeRect(node.x * w, node.y * h, node.size * w, node.size * h);
        });
    }
}

const debugVisualizer = new DebugVisualizer();
