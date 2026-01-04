/**
 * FrameForge - Video Frame Extractor
 * Extracts all frames from a video and packages them into a downloadable ZIP file.
 * All processing happens client-side in the browser.
 */

class FrameForge {
    constructor() {
        // DOM Elements
        this.uploadSection = document.getElementById('uploadSection');
        this.uploadZone = document.getElementById('uploadZone');
        this.videoInput = document.getElementById('videoInput');
        this.previewSection = document.getElementById('previewSection');
        this.videoPreview = document.getElementById('videoPreview');
        this.progressSection = document.getElementById('progressSection');
        this.resultSection = document.getElementById('resultSection');
        this.framePreviewSection = document.getElementById('framePreviewSection');
        this.frameGrid = document.getElementById('frameGrid');
        
        // Info Elements
        this.fileNameEl = document.getElementById('fileName');
        this.videoDurationEl = document.getElementById('videoDuration');
        this.videoResolutionEl = document.getElementById('videoResolution');
        this.estimatedFramesEl = document.getElementById('estimatedFrames');
        
        // Settings Elements
        this.frameFormat = document.getElementById('frameFormat');
        this.frameQuality = document.getElementById('frameQuality');
        this.qualityValue = document.getElementById('qualityValue');
        this.frameRate = document.getElementById('frameRate');
        this.frameScale = document.getElementById('frameScale');
        
        // Button Elements
        this.extractBtn = document.getElementById('extractBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.newVideoBtn = document.getElementById('newVideoBtn');
        
        // Progress Elements
        this.progressRing = document.getElementById('progressRing');
        this.progressPercentage = document.getElementById('progressPercentage');
        this.progressBar = document.getElementById('progressBar');
        this.progressTitle = document.getElementById('progressTitle');
        this.progressStatus = document.getElementById('progressStatus');
        this.framesProcessed = document.getElementById('framesProcessed');
        this.timeRemaining = document.getElementById('timeRemaining');
        
        // Result Elements
        this.resultMessage = document.getElementById('resultMessage');
        this.totalFrames = document.getElementById('totalFrames');
        this.zipSize = document.getElementById('zipSize');
        this.processingTime = document.getElementById('processingTime');
        
        // Canvas for frame extraction
        this.canvas = document.getElementById('extractionCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // State
        this.currentFile = null;
        this.zipBlob = null;
        this.extractedFrames = [];
        
        // Initialize
        this.init();
    }
    
    init() {
        this.createParticles();
        this.bindEvents();
        this.addProgressGradient();
    }
    
    createParticles() {
        const container = document.getElementById('particles');
        const particleCount = 30;
        
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = `${Math.random() * 100}%`;
            particle.style.top = `${Math.random() * 100}%`;
            particle.style.animationDelay = `${Math.random() * 15}s`;
            particle.style.animationDuration = `${15 + Math.random() * 10}s`;
            container.appendChild(particle);
        }
    }
    
    addProgressGradient() {
        // Add SVG gradient for progress ring
        const svg = this.progressRing.closest('svg');
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#6366f1"/>
                <stop offset="50%" stop-color="#8b5cf6"/>
                <stop offset="100%" stop-color="#ec4899"/>
            </linearGradient>
        `;
        svg.insertBefore(defs, svg.firstChild);
    }
    
    bindEvents() {
        // Upload zone events
        this.uploadZone.addEventListener('click', () => this.videoInput.click());
        this.uploadZone.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadZone.addEventListener('dragleave', () => this.handleDragLeave());
        this.uploadZone.addEventListener('drop', (e) => this.handleDrop(e));
        this.videoInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Quality slider
        this.frameQuality.addEventListener('input', () => {
            this.qualityValue.textContent = `${Math.round(this.frameQuality.value * 100)}%`;
        });
        
        // Frame rate change to update estimated frames
        this.frameRate.addEventListener('change', () => this.updateEstimatedFrames());
        
        // Button events
        this.extractBtn.addEventListener('click', () => this.extractFrames());
        this.resetBtn.addEventListener('click', () => this.reset());
        this.downloadBtn.addEventListener('click', () => this.downloadZip());
        this.newVideoBtn.addEventListener('click', () => this.reset());
    }
    
    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        this.uploadZone.classList.add('drag-over');
    }
    
    handleDragLeave() {
        this.uploadZone.classList.remove('drag-over');
    }
    
    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        this.uploadZone.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type.startsWith('video/')) {
            this.loadVideo(files[0]);
        }
    }
    
    handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            this.loadVideo(files[0]);
        }
    }
    
    loadVideo(file) {
        this.currentFile = file;
        const url = URL.createObjectURL(file);
        
        this.videoPreview.src = url;
        this.videoPreview.load();
        
        this.videoPreview.onloadedmetadata = () => {
            this.displayVideoInfo();
            this.showSection('preview');
        };
        
        this.videoPreview.onerror = () => {
            alert('Error loading video. Please try a different file.');
        };
    }
    
    displayVideoInfo() {
        const video = this.videoPreview;
        const file = this.currentFile;
        
        // File name
        this.fileNameEl.textContent = file.name;
        
        // Duration
        const duration = video.duration;
        const minutes = Math.floor(duration / 60);
        const seconds = Math.floor(duration % 60);
        this.videoDurationEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        // Resolution
        this.videoResolutionEl.textContent = `${video.videoWidth} × ${video.videoHeight}`;
        
        // Estimated frames
        this.updateEstimatedFrames();
    }
    
    updateEstimatedFrames() {
        const duration = this.videoPreview.duration;
        const selectedRate = this.frameRate.value;
        
        // Assume 30 fps for "all frames" estimation
        const fps = selectedRate === 'all' ? 30 : parseInt(selectedRate);
        const estimatedFrames = Math.floor(duration * fps);
        
        this.estimatedFramesEl.textContent = `~${estimatedFrames.toLocaleString()} frames`;
    }
    
    showSection(section) {
        this.uploadSection.classList.add('hidden');
        this.previewSection.classList.add('hidden');
        this.progressSection.classList.add('hidden');
        this.resultSection.classList.add('hidden');
        this.framePreviewSection.classList.add('hidden');
        
        switch (section) {
            case 'upload':
                this.uploadSection.classList.remove('hidden');
                break;
            case 'preview':
                this.previewSection.classList.remove('hidden');
                break;
            case 'progress':
                this.progressSection.classList.remove('hidden');
                break;
            case 'result':
                this.resultSection.classList.remove('hidden');
                this.framePreviewSection.classList.remove('hidden');
                break;
        }
    }
    
    async extractFrames() {
        const video = this.videoPreview;
        const format = this.frameFormat.value;
        const quality = parseFloat(this.frameQuality.value);
        const selectedRate = this.frameRate.value;
        const scale = parseFloat(this.frameScale.value);
        
        // Calculate dimensions
        const width = Math.floor(video.videoWidth * scale);
        const height = Math.floor(video.videoHeight * scale);
        
        this.canvas.width = width;
        this.canvas.height = height;
        
        // Show progress section
        this.showSection('progress');
        this.extractedFrames = [];
        
        // Calculate frame interval
        const duration = video.duration;
        let frameInterval;
        let totalFrames;
        
        if (selectedRate === 'all') {
            // For "all frames", we'll sample at roughly 30 fps
            // Note: Browser video seeking doesn't give us true frame-by-frame control
            frameInterval = 1 / 30;
            totalFrames = Math.floor(duration * 30);
        } else {
            const fps = parseInt(selectedRate);
            frameInterval = 1 / fps;
            totalFrames = Math.floor(duration * fps);
        }
        
        const startTime = performance.now();
        const zip = new JSZip();
        const folder = zip.folder('frames');
        
        let currentTime = 0;
        let frameCount = 0;
        
        // Function to seek and capture frame
        const captureFrame = () => {
            return new Promise((resolve) => {
                if (currentTime >= duration) {
                    resolve(null);
                    return;
                }
                
                video.currentTime = currentTime;
                
                video.onseeked = () => {
                    // Draw frame to canvas
                    this.ctx.drawImage(video, 0, 0, width, height);
                    
                    // Convert to blob
                    this.canvas.toBlob((blob) => {
                        frameCount++;
                        
                        // Get file extension
                        const ext = format === 'image/png' ? 'png' : 
                                   format === 'image/jpeg' ? 'jpg' : 'webp';
                        
                        const fileName = `frame_${frameCount.toString().padStart(6, '0')}.${ext}`;
                        
                        // Add to zip
                        folder.file(fileName, blob);
                        
                        // Store preview (first 12 frames)
                        if (this.extractedFrames.length < 12) {
                            this.extractedFrames.push(URL.createObjectURL(blob));
                        }
                        
                        // Update progress
                        const progress = Math.min((currentTime / duration) * 100, 100);
                        this.updateProgress(progress, frameCount, totalFrames, startTime);
                        
                        currentTime += frameInterval;
                        resolve(blob);
                    }, format, quality);
                };
            });
        };
        
        // Process frames
        this.progressTitle.textContent = 'Extracting Frames...';
        
        while (currentTime < duration) {
            await captureFrame();
            
            // Small delay to prevent UI blocking
            if (frameCount % 10 === 0) {
                await new Promise(r => setTimeout(r, 1));
            }
        }
        
        // Generate ZIP
        this.progressTitle.textContent = 'Creating ZIP File...';
        this.progressStatus.textContent = 'Compressing frames...';
        
        this.zipBlob = await zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: { level: 6 }
        }, (metadata) => {
            const progress = metadata.percent;
            this.updateProgress(progress, frameCount, frameCount, startTime);
        });
        
        // Show results
        const endTime = performance.now();
        const processingTime = ((endTime - startTime) / 1000).toFixed(1);
        const zipSizeMB = (this.zipBlob.size / (1024 * 1024)).toFixed(2);
        
        this.totalFrames.textContent = frameCount.toLocaleString();
        this.zipSize.textContent = `${zipSizeMB} MB`;
        this.processingTime.textContent = `${processingTime}s`;
        this.resultMessage.textContent = `Successfully extracted ${frameCount.toLocaleString()} frames`;
        
        // Show frame previews
        this.displayFramePreviews();
        
        this.showSection('result');
    }
    
    updateProgress(percent, currentFrame, totalFrames, startTime) {
        const roundedPercent = Math.round(percent);
        
        // Update percentage
        this.progressPercentage.textContent = `${roundedPercent}%`;
        
        // Update progress bar
        this.progressBar.style.width = `${percent}%`;
        
        // Update ring
        const circumference = 2 * Math.PI * 54; // radius = 54
        const offset = circumference - (percent / 100) * circumference;
        this.progressRing.style.strokeDashoffset = offset;
        
        // Update status
        this.framesProcessed.textContent = `${currentFrame.toLocaleString()} frames`;
        
        // Calculate time remaining
        const elapsed = (performance.now() - startTime) / 1000;
        if (percent > 5) {
            const estimated = (elapsed / percent) * 100;
            const remaining = Math.max(0, estimated - elapsed);
            
            if (remaining < 60) {
                this.timeRemaining.textContent = `~${Math.ceil(remaining)}s remaining`;
            } else {
                const mins = Math.floor(remaining / 60);
                const secs = Math.ceil(remaining % 60);
                this.timeRemaining.textContent = `~${mins}m ${secs}s remaining`;
            }
        }
        
        this.progressStatus.textContent = `Processing frame ${currentFrame.toLocaleString()} of ~${totalFrames.toLocaleString()}`;
    }
    
    displayFramePreviews() {
        this.frameGrid.innerHTML = '';
        
        this.extractedFrames.forEach((url, index) => {
            const item = document.createElement('div');
            item.className = 'frame-item';
            item.style.animationDelay = `${index * 0.05}s`;
            
            const img = document.createElement('img');
            img.src = url;
            img.alt = `Frame ${index + 1}`;
            
            item.appendChild(img);
            this.frameGrid.appendChild(item);
        });
    }
    
    downloadZip() {
        if (!this.zipBlob) return;
        
        const fileName = this.currentFile.name.replace(/\.[^/.]+$/, '') + '_frames.zip';
        const url = URL.createObjectURL(this.zipBlob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    }
    
    reset() {
        // Clean up URLs
        if (this.videoPreview.src) {
            URL.revokeObjectURL(this.videoPreview.src);
        }
        this.extractedFrames.forEach(url => URL.revokeObjectURL(url));
        
        // Reset state
        this.currentFile = null;
        this.zipBlob = null;
        this.extractedFrames = [];
        this.videoPreview.src = '';
        this.videoInput.value = '';
        
        // Reset progress
        this.progressBar.style.width = '0%';
        this.progressRing.style.strokeDashoffset = 339.292;
        this.progressPercentage.textContent = '0%';
        
        // Show upload section
        this.showSection('upload');
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new FrameForge();
});
