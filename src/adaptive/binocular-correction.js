// Binocular Correction System
// Independent eye tracking with distance, angle, and position-based corrections
// Simulates progressive lenses and binocular vision compensation

class BinocularCorrection {
    constructor() {
        this.enabled = false;
        this.leftEye = {
            position: { x: 0, y: 0, z: 0 }, // 3D position
            gaze: { x: 0.5, y: 0.5 }, // Screen coordinates
            distance: 60, // cm from screen
            angle: { horizontal: 0, vertical: 0 }, // degrees
            correction: null // Visual profile for this eye
        };
        
        this.rightEye = {
            position: { x: 0, y: 0, z: 0 },
            gaze: { x: 0.5, y: 0.5 },
            distance: 60,
            angle: { horizontal: 0, vertical: 0 },
            correction: null
        };
        
        this.interpupillaryDistance = 6.3; // cm (average adult IPD)
        this.screenWidth = 35; // cm (estimated)
        this.screenHeight = 20; // cm
        
        this.leftOverlay = null;
        this.rightOverlay = null;
        this.centerOverlay = null;
        
        this.faceMeshResults = null;
    }

    init() {
        console.log('Initializing Binocular Correction System...');
        this.createOverlays();
        this.estimateScreenSize();
        console.log('Binocular system initialized');
    }

    createOverlays() {
        const contentArea = document.getElementById('content-area');
        if (!contentArea) return;

        // Left eye correction overlay
        if (!this.leftOverlay) {
            this.leftOverlay = document.createElement('div');
            this.leftOverlay.id = 'binocular-left-overlay';
            this.leftOverlay.className = 'binocular-overlay';
            this.leftOverlay.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 50%;
                height: 100%;
                pointer-events: none;
                z-index: 25;
                transition: all 0.1s ease-out;
            `;
            contentArea.appendChild(this.leftOverlay);
        }

        // Right eye correction overlay
        if (!this.rightOverlay) {
            this.rightOverlay = document.createElement('div');
            this.rightOverlay.id = 'binocular-right-overlay';
            this.rightOverlay.className = 'binocular-overlay';
            this.rightOverlay.style.cssText = `
                position: absolute;
                top: 0;
                right: 0;
                width: 50%;
                height: 100%;
                pointer-events: none;
                z-index: 25;
                transition: all 0.1s ease-out;
            `;
            contentArea.appendChild(this.rightOverlay);
        }

        // Center overlap region (binocular fusion zone)
        if (!this.centerOverlay) {
            this.centerOverlay = document.createElement('div');
            this.centerOverlay.id = 'binocular-center-overlay';
            this.centerOverlay.className = 'binocular-overlay';
            this.centerOverlay.style.cssText = `
                position: absolute;
                top: 0;
                left: 25%;
                width: 50%;
                height: 100%;
                pointer-events: none;
                z-index: 24;
                transition: all 0.1s ease-out;
            `;
            contentArea.appendChild(this.centerOverlay);
        }
    }

    estimateScreenSize() {
        // Estimate physical screen size from viewport
        const screenWidthPx = window.screen.width;
        const screenHeightPx = window.screen.height;
        const dpi = window.devicePixelRatio * 96;
        
        // Convert to cm (1 inch = 2.54 cm)
        this.screenWidth = (screenWidthPx / dpi) * 2.54;
        this.screenHeight = (screenHeightPx / dpi) * 2.54;
        
        console.log(`Estimated screen size: ${this.screenWidth.toFixed(1)}cm × ${this.screenHeight.toFixed(1)}cm`);
    }

    updateFromFaceMesh(results) {
        if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
            return;
        }

        this.faceMeshResults = results;
        const landmarks = results.multiFaceLandmarks[0];

        // Extract individual eye landmarks
        // Left eye: 33, 133, 159, 145, 468 (iris center)
        // Right eye: 362, 263, 386, 374, 473 (iris center)
        
        const leftEyeLandmarks = {
            outer: landmarks[33],
            inner: landmarks[133],
            top: landmarks[159],
            bottom: landmarks[145],
            iris: landmarks[468] || this.getLandmarkCenter(landmarks, [33, 133, 159, 145])
        };

        const rightEyeLandmarks = {
            outer: landmarks[263],
            inner: landmarks[362],
            top: landmarks[386],
            bottom: landmarks[374],
            iris: landmarks[473] || this.getLandmarkCenter(landmarks, [362, 263, 386, 374])
        };

        // Calculate 3D positions and distances
        this.updateEyePosition('left', leftEyeLandmarks, landmarks);
        this.updateEyePosition('right', rightEyeLandmarks, landmarks);

        // Calculate gaze directions
        this.calculateGazeDirection('left', leftEyeLandmarks);
        this.calculateGazeDirection('right', rightEyeLandmarks);

        // Calculate viewing angles
        this.calculateViewingAngles();

        // Apply corrections if enabled
        if (this.enabled) {
            this.applyBinocularCorrections();
        }
    }

    getLandmarkCenter(landmarks, indices) {
        let x = 0, y = 0, z = 0;
        indices.forEach(i => {
            x += landmarks[i].x;
            y += landmarks[i].y;
            z += landmarks[i].z || 0;
        });
        return {
            x: x / indices.length,
            y: y / indices.length,
            z: z / indices.length
        };
    }

    updateEyePosition(eye, eyeLandmarks, allLandmarks) {
        const eyeData = eye === 'left' ? this.leftEye : this.rightEye;
        
        // 3D position from iris center
        eyeData.position.x = eyeLandmarks.iris.x;
        eyeData.position.y = eyeLandmarks.iris.y;
        eyeData.position.z = eyeLandmarks.iris.z || 0;

        // Estimate distance from screen using face width
        // Average face width: 14cm, IPD: 6.3cm
        const leftTemple = allLandmarks[234]; // Left temple
        const rightTemple = allLandmarks[454]; // Right temple
        const faceWidthNormalized = Math.abs(rightTemple.x - leftTemple.x);
        
        // Estimate distance (inverse relationship with face width)
        // Closer = larger face width, farther = smaller face width
        const referenceFaceWidth = 0.5; // Normalized width at ~60cm
        const referenceDistance = 60; // cm
        
        eyeData.distance = (referenceFaceWidth / faceWidthNormalized) * referenceDistance;
        eyeData.distance = Math.max(30, Math.min(100, eyeData.distance)); // Clamp 30-100cm
    }

    calculateGazeDirection(eye, eyeLandmarks) {
        const eyeData = eye === 'left' ? this.leftEye : this.rightEye;
        
        // Calculate eye center
        const eyeCenter = {
            x: (eyeLandmarks.outer.x + eyeLandmarks.inner.x) / 2,
            y: (eyeLandmarks.top.y + eyeLandmarks.bottom.y) / 2
        };

        // Iris position relative to eye center
        const irisOffset = {
            x: eyeLandmarks.iris.x - eyeCenter.x,
            y: eyeLandmarks.iris.y - eyeCenter.y
        };

        // Map to screen coordinates (0-1)
        // Invert X because camera is mirrored
        eyeData.gaze.x = 0.5 - (irisOffset.x * 5); // Scale factor for sensitivity
        eyeData.gaze.y = 0.5 + (irisOffset.y * 5);

        // Clamp to screen bounds
        eyeData.gaze.x = Math.max(0, Math.min(1, eyeData.gaze.x));
        eyeData.gaze.y = Math.max(0, Math.min(1, eyeData.gaze.y));
    }

    calculateViewingAngles() {
        // Calculate horizontal and vertical viewing angles for each eye
        
        // Left eye
        const leftScreenX = this.leftEye.gaze.x * this.screenWidth;
        const leftScreenY = this.leftEye.gaze.y * this.screenHeight;
        
        this.leftEye.angle.horizontal = Math.atan2(
            leftScreenX - (this.screenWidth / 2) - (this.interpupillaryDistance / 2),
            this.leftEye.distance
        ) * (180 / Math.PI);
        
        this.leftEye.angle.vertical = Math.atan2(
            leftScreenY - (this.screenHeight / 2),
            this.leftEye.distance
        ) * (180 / Math.PI);

        // Right eye
        const rightScreenX = this.rightEye.gaze.x * this.screenWidth;
        const rightScreenY = this.rightEye.gaze.y * this.screenHeight;
        
        this.rightEye.angle.horizontal = Math.atan2(
            rightScreenX - (this.screenWidth / 2) + (this.interpupillaryDistance / 2),
            this.rightEye.distance
        ) * (180 / Math.PI);
        
        this.rightEye.angle.vertical = Math.atan2(
            rightScreenY - (this.screenHeight / 2),
            this.rightEye.distance
        ) * (180 / Math.PI);
    }

    applyBinocularCorrections() {
        // Apply independent corrections for each eye based on:
        // 1. Distance from screen (accommodation)
        // 2. Viewing angle (peripheral distortion)
        // 3. Gaze position (regional correction)
        // 4. Individual eye correction profile

        this.applyEyeCorrection('left');
        this.applyEyeCorrection('right');
        this.applyBinocularFusion();
    }

    applyEyeCorrection(eye) {
        const eyeData = eye === 'left' ? this.leftEye : this.rightEye;
        const overlay = eye === 'left' ? this.leftOverlay : this.rightOverlay;
        
        if (!overlay) return;

        // Distance-based correction (accommodation)
        // Closer = need more correction, farther = less correction
        const distanceFactor = this.calculateDistanceFactor(eyeData.distance);
        
        // Angle-based correction (peripheral distortion)
        const angleFactor = this.calculateAngleFactor(eyeData.angle);
        
        // Gaze-based correction (regional enhancement)
        const gazeFactor = this.calculateGazeFactor(eyeData.gaze, eye);

        // Combine factors
        const totalContrast = 100 + (distanceFactor.contrast + angleFactor.contrast + gazeFactor.contrast);
        const totalSharpness = distanceFactor.sharpness + angleFactor.sharpness + gazeFactor.sharpness;
        const totalBrightness = 100 + (distanceFactor.brightness + angleFactor.brightness);

        // Apply to overlay
        overlay.style.backdropFilter = `
            contrast(${totalContrast}%)
            brightness(${totalBrightness}%)
        `;

        // Apply sharpening via text-shadow (simplified)
        if (totalSharpness > 0) {
            overlay.style.textShadow = `0 0 ${totalSharpness * 0.01}px currentColor`;
        }

        // Adjust opacity based on confidence
        overlay.style.opacity = 0.3 + (gazeFactor.confidence * 0.3);

        // Visual feedback for debugging
        if (eye === 'left') {
            overlay.style.borderRight = `2px solid rgba(0, 255, 0, ${gazeFactor.confidence})`;
        } else {
            overlay.style.borderLeft = `2px solid rgba(0, 0, 255, ${gazeFactor.confidence})`;
        }
    }

    calculateDistanceFactor(distance) {
        // Optimal viewing distance: 50-70cm
        // Closer: need more contrast and sharpness
        // Farther: need less correction
        
        const optimalDistance = 60;
        const deviation = Math.abs(distance - optimalDistance);
        const deviationFactor = deviation / optimalDistance;

        return {
            contrast: distance < optimalDistance ? deviationFactor * 20 : -deviationFactor * 10,
            sharpness: distance < optimalDistance ? deviationFactor * 30 : 0,
            brightness: distance < optimalDistance ? deviationFactor * 5 : -deviationFactor * 5
        };
    }

    calculateAngleFactor(angle) {
        // Peripheral viewing (large angles) needs more correction
        // Central viewing (small angles) needs less
        
        const totalAngle = Math.sqrt(
            angle.horizontal * angle.horizontal + 
            angle.vertical * angle.vertical
        );
        
        const peripheralFactor = Math.min(totalAngle / 30, 1); // Normalize to 0-1

        return {
            contrast: peripheralFactor * 15,
            sharpness: peripheralFactor * 20,
            brightness: -peripheralFactor * 5 // Slightly darker at periphery
        };
    }

    calculateGazeFactor(gaze, eye) {
        // Enhance the region where the eye is looking
        // Left eye: enhance left side more
        // Right eye: enhance right side more
        
        const isLeftEye = eye === 'left';
        const preferredSide = isLeftEye ? (1 - gaze.x) : gaze.x;
        
        // Confidence based on how much the eye is looking at "its" side
        const confidence = Math.max(0, Math.min(1, preferredSide));

        return {
            contrast: confidence * 10,
            sharpness: confidence * 15,
            confidence: confidence
        };
    }

    applyBinocularFusion() {
        // Apply correction to the central binocular fusion zone
        // This is where both eyes see the same content
        
        if (!this.centerOverlay) return;

        // Average the corrections from both eyes
        const avgDistance = (this.leftEye.distance + this.rightEye.distance) / 2;
        const avgGazeX = (this.leftEye.gaze.x + this.rightEye.gaze.x) / 2;
        const avgGazeY = (this.leftEye.gaze.y + this.rightEye.gaze.y) / 2;

        // Calculate vergence (eye convergence)
        const vergence = Math.abs(this.leftEye.angle.horizontal - this.rightEye.angle.horizontal);
        
        // Higher vergence (closer viewing) = more correction needed
        const vergenceFactor = Math.min(vergence / 10, 1);

        const fusionContrast = 100 + (vergenceFactor * 15);
        const fusionBrightness = 100 + (vergenceFactor * 5);

        this.centerOverlay.style.backdropFilter = `
            contrast(${fusionContrast}%)
            brightness(${fusionBrightness}%)
        `;
        
        this.centerOverlay.style.opacity = 0.2;
    }

    setEyeCorrection(eye, correction) {
        // Set individual correction profile for an eye
        // correction: { condition, severity, axis, etc. }
        
        if (eye === 'left') {
            this.leftEye.correction = correction;
        } else if (eye === 'right') {
            this.rightEye.correction = correction;
        }
        
        console.log(`${eye} eye correction set:`, correction);
    }

    enable() {
        this.enabled = true;
        console.log('Binocular correction enabled');
    }

    disable() {
        this.enabled = false;
        
        // Clear overlays
        if (this.leftOverlay) {
            this.leftOverlay.style.backdropFilter = 'none';
            this.leftOverlay.style.opacity = 0;
        }
        if (this.rightOverlay) {
            this.rightOverlay.style.backdropFilter = 'none';
            this.rightOverlay.style.opacity = 0;
        }
        if (this.centerOverlay) {
            this.centerOverlay.style.backdropFilter = 'none';
            this.centerOverlay.style.opacity = 0;
        }
        
        console.log('Binocular correction disabled');
    }

    getDebugInfo() {
        return {
            leftEye: {
                distance: this.leftEye.distance.toFixed(1) + ' cm',
                gaze: `(${(this.leftEye.gaze.x * 100).toFixed(0)}%, ${(this.leftEye.gaze.y * 100).toFixed(0)}%)`,
                angle: `H: ${this.leftEye.angle.horizontal.toFixed(1)}°, V: ${this.leftEye.angle.vertical.toFixed(1)}°`
            },
            rightEye: {
                distance: this.rightEye.distance.toFixed(1) + ' cm',
                gaze: `(${(this.rightEye.gaze.x * 100).toFixed(0)}%, ${(this.rightEye.gaze.y * 100).toFixed(0)}%)`,
                angle: `H: ${this.rightEye.angle.horizontal.toFixed(1)}°, V: ${this.rightEye.angle.vertical.toFixed(1)}°`
            },
            vergence: Math.abs(this.leftEye.angle.horizontal - this.rightEye.angle.horizontal).toFixed(1) + '°',
            avgDistance: ((this.leftEye.distance + this.rightEye.distance) / 2).toFixed(1) + ' cm'
        };
    }
}

// Global instance
const binocularCorrection = new BinocularCorrection();
