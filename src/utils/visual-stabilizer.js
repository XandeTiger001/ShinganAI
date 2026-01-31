// Visual Stabilizer - Prevents fatigue and perceptual instability
// Smooth transitions, rate limiting, temporal easing

class VisualStabilizer {
    constructor() {
        // Rate limiting
        this.limits = {
            maxDeltaPerFrame: 0.02,    // Max change per frame (2%)
            maxDeltaPerSecond: 0.1,    // Max change per second (10%)
            easingDuration: 300,       // ms for transitions
            smoothingWindow: 5         // frames for averaging
        };
        
        // Current smoothed state
        this.currentState = {
            warpX: new Float32Array(256),
            warpY: new Float32Array(256),
            sharpen: new Float32Array(256),
            contrast: new Float32Array(256)
        };
        
        // Target state (what we're easing toward)
        this.targetState = {
            warpX: new Float32Array(256),
            warpY: new Float32Array(256),
            sharpen: new Float32Array(256),
            contrast: new Float32Array(256)
        };
        
        // Velocity for momentum-based smoothing
        this.velocity = {
            warpX: new Float32Array(256),
            warpY: new Float32Array(256),
            sharpen: new Float32Array(256),
            contrast: new Float32Array(256)
        };
        
        // History for temporal smoothing
        this.history = [];
        this.maxHistory = 10;
        
        // Timing
        this.lastUpdate = performance.now();
        this.isActive = false;
        
        this.init();
    }

    init() {
        // Initialize to neutral (0.5)
        for (let i = 0; i < 256; i++) {
            this.currentState.warpX[i] = 0.5;
            this.currentState.warpY[i] = 0.5;
            this.currentState.sharpen[i] = 0.5;
            this.currentState.contrast[i] = 0.5;
            
            this.targetState.warpX[i] = 0.5;
            this.targetState.warpY[i] = 0.5;
            this.targetState.sharpen[i] = 0.5;
            this.targetState.contrast[i] = 0.5;
        }
    }

    // Set new target values (will be eased toward)
    setTarget(correctionData, gridSize = 16) {
        const total = gridSize * gridSize;
        
        for (let i = 0; i < total && i < 256; i++) {
            const idx = i * 4;
            this.targetState.warpX[i] = correctionData[idx];
            this.targetState.warpY[i] = correctionData[idx + 1];
            this.targetState.sharpen[i] = correctionData[idx + 2];
            this.targetState.contrast[i] = correctionData[idx + 3];
        }
    }

    // Update with rate limiting and easing
    update() {
        const now = performance.now();
        const dt = Math.min((now - this.lastUpdate) / 1000, 0.1); // Cap at 100ms
        this.lastUpdate = now;
        
        const maxDelta = this.limits.maxDeltaPerSecond * dt;
        
        for (let i = 0; i < 256; i++) {
            this.updateChannel('warpX', i, maxDelta, dt);
            this.updateChannel('warpY', i, maxDelta, dt);
            this.updateChannel('sharpen', i, maxDelta, dt);
            this.updateChannel('contrast', i, maxDelta, dt);
        }
        
        // Store in history for temporal smoothing
        this.storeHistory();
        
        return this.getSmoothedOutput();
    }

    updateChannel(channel, index, maxDelta, dt) {
        const current = this.currentState[channel][index];
        const target = this.targetState[channel][index];
        const vel = this.velocity[channel][index];
        
        // Calculate desired delta
        let delta = target - current;
        
        // Rate limit
        delta = Math.max(-maxDelta, Math.min(maxDelta, delta));
        
        // Apply with momentum (spring-damper system)
        const spring = 8.0;  // Spring constant
        const damping = 0.7; // Damping ratio
        
        const acceleration = spring * delta - damping * vel;
        const newVel = vel + acceleration * dt;
        const newPos = current + newVel * dt;
        
        // Clamp to valid range
        this.currentState[channel][index] = Math.max(0, Math.min(1, newPos));
        this.velocity[channel][index] = newVel * 0.95; // Decay velocity
    }

    storeHistory() {
        const snapshot = {
            timestamp: performance.now(),
            warpX: new Float32Array(this.currentState.warpX),
            warpY: new Float32Array(this.currentState.warpY),
            sharpen: new Float32Array(this.currentState.sharpen),
            contrast: new Float32Array(this.currentState.contrast)
        };
        
        this.history.push(snapshot);
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
    }

    getSmoothedOutput() {
        if (this.history.length < 2) {
            return this.currentStateToArray();
        }
        
        // Temporal averaging with exponential weights
        const output = new Float32Array(256 * 4);
        const weights = this.history.map((_, i) => Math.exp(i - this.history.length + 1));
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        
        for (let i = 0; i < 256; i++) {
            let warpX = 0, warpY = 0, sharpen = 0, contrast = 0;
            
            this.history.forEach((h, j) => {
                const w = weights[j] / totalWeight;
                warpX += h.warpX[i] * w;
                warpY += h.warpY[i] * w;
                sharpen += h.sharpen[i] * w;
                contrast += h.contrast[i] * w;
            });
            
            output[i * 4] = warpX;
            output[i * 4 + 1] = warpY;
            output[i * 4 + 2] = sharpen;
            output[i * 4 + 3] = contrast;
        }
        
        return output;
    }

    currentStateToArray() {
        const output = new Float32Array(256 * 4);
        for (let i = 0; i < 256; i++) {
            output[i * 4] = this.currentState.warpX[i];
            output[i * 4 + 1] = this.currentState.warpY[i];
            output[i * 4 + 2] = this.currentState.sharpen[i];
            output[i * 4 + 3] = this.currentState.contrast[i];
        }
        return output;
    }

    // Check if system is still transitioning
    isTransitioning() {
        for (let i = 0; i < 256; i++) {
            if (Math.abs(this.velocity.warpX[i]) > 0.001) return true;
            if (Math.abs(this.velocity.warpY[i]) > 0.001) return true;
        }
        return false;
    }

    // Emergency stop - instant reset
    emergencyStop() {
        for (let i = 0; i < 256; i++) {
            this.velocity.warpX[i] = 0;
            this.velocity.warpY[i] = 0;
            this.velocity.sharpen[i] = 0;
            this.velocity.contrast[i] = 0;
        }
    }
}

const visualStabilizer = new VisualStabilizer();
