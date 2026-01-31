// Eye Tracking System using MediaPipe Face Mesh
// Detects head/eye position for adaptive regional filters

class EyeTrackingSystem {
    constructor() {
        this.isActive = false;
        this.faceMesh = null;
        this.camera = null;
        this.videoElement = null;
        this.canvasElement = null;
        this.ctx = null;
        
        this.eyePosition = {
            x: 0.5,  // 0 = left, 1 = right
            y: 0.5,  // 0 = top, 1 = bottom
            headTilt: 0  // degrees
        };
        
        this.callbacks = [];
    }

    async init() {
        this.videoElement = document.getElementById('camera-feed');
        this.canvasElement = document.getElementById('face-canvas');
        
        if (!this.videoElement || !this.canvasElement) {
            console.warn('Eye tracking elements not found');
            return false;
        }
        
        this.ctx = this.canvasElement.getContext('2d');
        
        try {
            // Initialize MediaPipe Face Mesh
            this.faceMesh = new FaceMesh({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
                }
            });
            
            this.faceMesh.setOptions({
                maxNumFaces: 1,
                refineLandmarks: true,
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5
            });
            
            this.faceMesh.onResults((results) => this.onResults(results));
            
            return true;
        } catch (error) {
            console.error('Failed to initialize Face Mesh:', error);
            return false;
        }
    }

    async start() {
        if (this.isActive) return;
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: 320, height: 240 }
            });
            
            this.videoElement.srcObject = stream;
            
            this.camera = new Camera(this.videoElement, {
                onFrame: async () => {
                    if (this.faceMesh && this.isActive) {
                        await this.faceMesh.send({ image: this.videoElement });
                    }
                },
                width: 320,
                height: 240
            });
            
            await this.camera.start();
            this.isActive = true;
            
            document.getElementById('camera-container')?.classList.remove('hidden');
            this.updateStatus('Active');
            
            return true;
        } catch (error) {
            console.error('Camera access denied:', error);
            this.updateStatus('Camera denied');
            return false;
        }
    }

    stop() {
        this.isActive = false;
        
        if (this.camera) {
            this.camera.stop();
        }
        
        if (this.videoElement?.srcObject) {
            this.videoElement.srcObject.getTracks().forEach(track => track.stop());
        }
        
        document.getElementById('camera-container')?.classList.add('hidden');
        this.updateStatus('Off');
    }


    onResults(results) {
        if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
            return;
        }
        
        const landmarks = results.multiFaceLandmarks[0];
        
        // Key landmarks for eye tracking
        // Left eye: 33, 133 (corners), 159, 145 (top/bottom)
        // Right eye: 362, 263 (corners), 386, 374 (top/bottom)
        // Nose tip: 1
        
        const leftEyeCenter = this.getLandmarkCenter(landmarks, [33, 133, 159, 145]);
        const rightEyeCenter = this.getLandmarkCenter(landmarks, [362, 263, 386, 374]);
        const noseTip = landmarks[1];
        
        // Calculate gaze direction based on eye positions relative to face
        const eyeMidpoint = {
            x: (leftEyeCenter.x + rightEyeCenter.x) / 2,
            y: (leftEyeCenter.y + rightEyeCenter.y) / 2
        };
        
        // Estimate where user is looking on screen
        // Invert X because camera is mirrored
        this.eyePosition.x = 1 - eyeMidpoint.x;
        this.eyePosition.y = eyeMidpoint.y;
        
        // Calculate head tilt
        const eyeDeltaY = rightEyeCenter.y - leftEyeCenter.y;
        this.eyePosition.headTilt = Math.atan2(eyeDeltaY, 0.1) * (180 / Math.PI);
        
        // Update binocular correction system if available
        if (typeof binocularCorrection !== 'undefined') {
            binocularCorrection.updateFromFaceMesh(results);
        }
        
        // Draw debug visualization
        this.drawDebug(landmarks, leftEyeCenter, rightEyeCenter);
        
        // Notify callbacks
        this.callbacks.forEach(cb => cb(this.eyePosition));
    }

    getLandmarkCenter(landmarks, indices) {
        let x = 0, y = 0;
        indices.forEach(i => {
            x += landmarks[i].x;
            y += landmarks[i].y;
        });
        return {
            x: x / indices.length,
            y: y / indices.length
        };
    }

    drawDebug(landmarks, leftEye, rightEye) {
        if (!this.ctx) return;
        
        const w = this.canvasElement.width;
        const h = this.canvasElement.height;
        
        this.ctx.clearRect(0, 0, w, h);
        
        // Draw eye positions
        this.ctx.fillStyle = '#00ff00';
        this.ctx.beginPath();
        this.ctx.arc(leftEye.x * w, leftEye.y * h, 5, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(rightEye.x * w, rightEye.y * h, 5, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw gaze indicator
        this.ctx.fillStyle = '#ff0000';
        this.ctx.beginPath();
        this.ctx.arc(
            this.eyePosition.x * w,
            this.eyePosition.y * h,
            8, 0, Math.PI * 2
        );
        this.ctx.fill();
    }

    onPositionUpdate(callback) {
        this.callbacks.push(callback);
    }

    updateStatus(status) {
        const statusEl = document.getElementById('tracking-status');
        if (statusEl) {
            statusEl.textContent = status;
        }
    }

    getPosition() {
        return this.eyePosition;
    }

    isTracking() {
        return this.isActive;
    }
}

// Global instance
const eyeTracking = new EyeTrackingSystem();
