// Enhanced Eye Tracking with Smoothing and ML Integration

class EnhancedTracking {
    constructor() {
        this.gazeData = [];
        this.smoothingWindow = 5;
        this.currentGaze = { x: 0.5, y: 0.5 };
    }

    // Smooth gaze using moving average
    smoothGaze(rawX, rawY) {
        this.gazeData.push({ x: rawX, y: rawY, t: Date.now() });
        
        if (this.gazeData.length > this.smoothingWindow) {
            this.gazeData.shift();
        }
        
        const avgX = this.gazeData.reduce((sum, d) => sum + d.x, 0) / this.gazeData.length;
        const avgY = this.gazeData.reduce((sum, d) => sum + d.y, 0) / this.gazeData.length;
        
        this.currentGaze = { x: avgX, y: avgY };
        return this.currentGaze;
    }

    // Get current smoothed gaze
    getGaze() {
        return this.currentGaze;
    }

    // Predict next gaze position (simple linear extrapolation)
    predictGaze() {
        if (this.gazeData.length < 3) return this.currentGaze;
        
        const recent = this.gazeData.slice(-3);
        const vx = (recent[2].x - recent[0].x) / 2;
        const vy = (recent[2].y - recent[0].y) / 2;
        
        return {
            x: Math.max(0, Math.min(1, this.currentGaze.x + vx)),
            y: Math.max(0, Math.min(1, this.currentGaze.y + vy))
        };
    }
}

const enhancedTracking = new EnhancedTracking();
