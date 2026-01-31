// Adaptive Grid System with Eye Model
// Dynamic resolution based on gaze, distortion, and feedback sensitivity

class AdaptiveGrid {
    constructor() {
        this.baseSize = 8;
        this.maxDepth = 3; // Max subdivision levels (8 -> 16 -> 32 -> 64)
        this.nodes = new Map(); // QuadTree nodes
        this.root = null;
        
        // Subdivision thresholds
        this.thresholds = {
            gazeWeight: 0.4,      // How much gaze affects subdivision
            distortionWeight: 0.3, // How much distortion affects it
            feedbackWeight: 0.3,   // How much feedback sensitivity affects it
            minSubdivideScore: 0.5 // Minimum score to subdivide
        };
        
        // Heatmaps for adaptive decisions
        this.gazeHeatmap = null;
        this.distortionMap = null;
        this.sensitivityMap = null;
        
        this.init();
    }

    init() {
        this.initHeatmaps();
        this.buildQuadTree();
    }

    initHeatmaps() {
        const size = this.baseSize * Math.pow(2, this.maxDepth);
        const total = size * size;
        
        this.gazeHeatmap = new Float32Array(total);
        this.distortionMap = new Float32Array(total);
        this.sensitivityMap = new Float32Array(total);
        
        // Initialize with center bias for gaze
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const cx = (x / size) - 0.5;
                const cy = (y / size) - 0.5;
                const dist = Math.sqrt(cx * cx + cy * cy);
                
                // Center has higher initial gaze probability
                this.gazeHeatmap[y * size + x] = Math.max(0, 1 - dist * 2);
            }
        }
    }

    // QuadTree Node
    createNode(x, y, size, depth) {
        return {
            x, y, size, depth,
            children: null,
            correction: {
                warpX: 0, warpY: 0,
                sharpen: 0.5, contrast: 0.5,
                axis: 0
            },
            stats: {
                gazeTime: 0,
                feedbackCount: 0,
                improvementRate: 0.5
            }
        };
    }

    buildQuadTree() {
        this.root = this.createNode(0, 0, 1, 0);
        this.subdivideRecursive(this.root);
        this.indexNodes();
    }

    subdivideRecursive(node) {
        if (node.depth >= this.maxDepth) return;
        
        const score = this.calculateSubdivisionScore(node);
        
        if (score >= this.thresholds.minSubdivideScore) {
            this.subdivide(node);
            node.children.forEach(child => this.subdivideRecursive(child));
        }
    }

    subdivide(node) {
        const halfSize = node.size / 2;
        const newDepth = node.depth + 1;
        
        node.children = [
            this.createNode(node.x, node.y, halfSize, newDepth),
            this.createNode(node.x + halfSize, node.y, halfSize, newDepth),
            this.createNode(node.x, node.y + halfSize, halfSize, newDepth),
            this.createNode(node.x + halfSize, node.y + halfSize, halfSize, newDepth)
        ];
        
        // Inherit parent correction
        node.children.forEach(child => {
            child.correction = { ...node.correction };
        });
    }

    calculateSubdivisionScore(node) {
        const cx = node.x + node.size / 2;
        const cy = node.y + node.size / 2;
        
        const gazeScore = this.sampleHeatmap(this.gazeHeatmap, cx, cy);
        const distortionScore = this.sampleHeatmap(this.distortionMap, cx, cy);
        const sensitivityScore = this.sampleHeatmap(this.sensitivityMap, cx, cy);
        
        return (
            gazeScore * this.thresholds.gazeWeight +
            distortionScore * this.thresholds.distortionWeight +
            sensitivityScore * this.thresholds.feedbackWeight
        );
    }

    sampleHeatmap(heatmap, x, y) {
        const size = Math.sqrt(heatmap.length);
        const px = Math.floor(x * size);
        const py = Math.floor(y * size);
        const idx = Math.min(py * size + px, heatmap.length - 1);
        return heatmap[Math.max(0, idx)];
    }

    indexNodes() {
        this.nodes.clear();
        this.indexNodeRecursive(this.root, '');
    }

    indexNodeRecursive(node, path) {
        this.nodes.set(path || 'root', node);
        if (node.children) {
            node.children.forEach((child, i) => {
                this.indexNodeRecursive(child, path + i);
            });
        }
    }


    // ==========================================
    // GAZE TRACKING INTEGRATION
    // ==========================================

    updateGaze(x, y, duration = 16) {
        const size = Math.sqrt(this.gazeHeatmap.length);
        const radius = size * 0.1; // Gaze influence radius
        
        const px = x * size;
        const py = y * size;
        
        // Update heatmap with gaussian falloff
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const tx = Math.floor(px + dx);
                const ty = Math.floor(py + dy);
                
                if (tx >= 0 && tx < size && ty >= 0 && ty < size) {
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const weight = Math.exp(-dist * dist / (radius * radius * 0.5));
                    const idx = ty * size + tx;
                    
                    // Accumulate gaze time with decay
                    this.gazeHeatmap[idx] = Math.min(1, 
                        this.gazeHeatmap[idx] * 0.999 + weight * duration * 0.0001
                    );
                }
            }
        }
        
        // Check if subdivision needed
        this.checkAdaptiveSubdivision(x, y);
    }

    checkAdaptiveSubdivision(x, y) {
        const node = this.getNodeAt(x, y);
        if (!node || node.depth >= this.maxDepth) return;
        
        const score = this.calculateSubdivisionScore(node);
        
        if (score >= this.thresholds.minSubdivideScore && !node.children) {
            this.subdivide(node);
            this.indexNodes();
            this.onGridChanged?.();
        }
    }

    getNodeAt(x, y) {
        let node = this.root;
        
        while (node.children) {
            const midX = node.x + node.size / 2;
            const midY = node.y + node.size / 2;
            
            const quadrant = (x >= midX ? 1 : 0) + (y >= midY ? 2 : 0);
            node = node.children[quadrant];
        }
        
        return node;
    }

    // ==========================================
    // DISTORTION MAPPING
    // ==========================================

    setDistortionFromCalibration(model) {
        const size = Math.sqrt(this.distortionMap.length);
        
        if (model.distortion?.type === 'keratoconus') {
            // Keratoconus: radial distortion from cone apex
            const apexX = model.distortion.apexX || 0.6;
            const apexY = model.distortion.apexY || 0.6;
            
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const dx = (x / size) - apexX;
                    const dy = (y / size) - apexY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    // Higher distortion near apex
                    this.distortionMap[y * size + x] = Math.exp(-dist * 3);
                }
            }
        } else if (model.astigmatism?.magnitude > 0) {
            // Astigmatism: directional distortion
            const axis = model.astigmatism.axis * Math.PI / 180;
            const mag = model.astigmatism.magnitude;
            
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const nx = (x / size) - 0.5;
                    const ny = (y / size) - 0.5;
                    
                    // Project onto astigmatism axis
                    const proj = Math.abs(nx * Math.cos(axis) + ny * Math.sin(axis));
                    this.distortionMap[y * size + x] = proj * mag / 3;
                }
            }
        }
        
        this.rebuildAdaptive();
    }

    // ==========================================
    // FEEDBACK SENSITIVITY
    // ==========================================

    recordFeedback(x, y, wasImprovement) {
        const size = Math.sqrt(this.sensitivityMap.length);
        const px = Math.floor(x * size);
        const py = Math.floor(y * size);
        const radius = size * 0.05;
        
        // Update sensitivity map
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const tx = Math.floor(px + dx);
                const ty = Math.floor(py + dy);
                
                if (tx >= 0 && tx < size && ty >= 0 && ty < size) {
                    const idx = ty * size + tx;
                    
                    if (wasImprovement) {
                        // Area is sensitive to changes - increase resolution
                        this.sensitivityMap[idx] = Math.min(1, this.sensitivityMap[idx] + 0.1);
                    } else {
                        // Area rejected change - might need finer control
                        this.sensitivityMap[idx] = Math.min(1, this.sensitivityMap[idx] + 0.05);
                    }
                }
            }
        }
        
        // Update node stats
        const node = this.getNodeAt(x, y);
        if (node) {
            node.stats.feedbackCount++;
            node.stats.improvementRate = 
                (node.stats.improvementRate * 0.9) + (wasImprovement ? 0.1 : 0);
        }
        
        this.checkAdaptiveSubdivision(x, y);
    }

    rebuildAdaptive() {
        this.root = this.createNode(0, 0, 1, 0);
        this.subdivideRecursive(this.root);
        this.indexNodes();
        this.onGridChanged?.();
    }


    // ==========================================
    // CORRECTION DATA EXPORT
    // ==========================================

    getCorrectionAt(x, y) {
        const node = this.getNodeAt(x, y);
        return node ? node.correction : null;
    }

    setCorrectionAt(x, y, correction) {
        const node = this.getNodeAt(x, y);
        if (node) {
            Object.assign(node.correction, correction);
        }
    }

    // Export to flat texture for WebGL
    exportToTexture(textureSize = 64) {
        const data = new Float32Array(textureSize * textureSize * 4);
        
        for (let y = 0; y < textureSize; y++) {
            for (let x = 0; x < textureSize; x++) {
                const nx = x / textureSize;
                const ny = y / textureSize;
                const node = this.getNodeAt(nx, ny);
                const idx = (y * textureSize + x) * 4;
                
                if (node) {
                    data[idx + 0] = 0.5 + node.correction.warpX * 0.5;
                    data[idx + 1] = 0.5 + node.correction.warpY * 0.5;
                    data[idx + 2] = node.correction.sharpen;
                    data[idx + 3] = node.correction.contrast;
                } else {
                    data[idx] = data[idx + 1] = data[idx + 2] = data[idx + 3] = 0.5;
                }
            }
        }
        
        return data;
    }

    // Get all leaf nodes for rendering
    getLeafNodes() {
        const leaves = [];
        this.collectLeaves(this.root, leaves);
        return leaves;
    }

    collectLeaves(node, leaves) {
        if (!node.children) {
            leaves.push(node);
        } else {
            node.children.forEach(child => this.collectLeaves(child, leaves));
        }
    }

    // Statistics
    getStats() {
        const leaves = this.getLeafNodes();
        const depths = leaves.map(n => n.depth);
        
        return {
            totalNodes: this.nodes.size,
            leafNodes: leaves.length,
            minDepth: Math.min(...depths),
            maxDepth: Math.max(...depths),
            avgDepth: depths.reduce((a, b) => a + b, 0) / depths.length,
            effectiveResolution: Math.pow(2, Math.max(...depths)) * this.baseSize
        };
    }
}

// Global instance
const adaptiveGrid = new AdaptiveGrid();
