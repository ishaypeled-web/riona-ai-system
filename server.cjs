const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');
const ffprobeStatic = require('ffprobe-static');
const sharp = require('sharp');
const OpenAI = require('openai');

// Configure FFmpeg
ffmpeg.setFfmpegPath(ffmpegStatic);
ffmpeg.setFfprobePath(ffprobeStatic);

const app = express();
const PORT = 3011;

app.use(express.json());
app.use(express.static('dist'));

// Initialize OpenAI
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// In-memory storage for demo (matches reference project structure)
let plans = [
    { 
        id: '1', 
        name: 'מאוזנת', 
        description: 'תכנית תזונה מאוזנת', 
        createdAt: new Date().toISOString(),
        files: []
    },
    { 
        id: '2', 
        name: 'תכנית לדוגמה', 
        description: 'תכנית לדוגמה', 
        createdAt: new Date().toISOString(),
        files: []
    }
];

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const upload = multer({ storage: storage });

// Professional media processing functions
async function processVideoFile(filePath, fileRecord) {
    return new Promise((resolve, reject) => {
        console.log(`🎥 Starting video analysis for ${fileRecord.name}...`);
        
        ffmpeg.ffprobe(filePath, async (err, metadata) => {
            if (err) {
                console.error('FFprobe error:', err);
                return reject(err);
            }

            try {
                // Extract video metadata
                const videoStream = metadata.streams.find(s => s.codec_type === 'video');
                const audioStream = metadata.streams.find(s => s.codec_type === 'audio');
                
                const analysis = {
                    duration: metadata.format.duration,
                    size: metadata.format.size,
                    bitrate: metadata.format.bit_rate,
                    video: videoStream ? {
                        codec: videoStream.codec_name,
                        width: videoStream.width,
                        height: videoStream.height,
                        fps: eval(videoStream.r_frame_rate)
                    } : null,
                    audio: audioStream ? {
                        codec: audioStream.codec_name,
                        sample_rate: audioStream.sample_rate,
                        channels: audioStream.channels
                    } : null
                };

                // Extract a frame for AI analysis
                const frameOutputPath = `uploads/frame_${fileRecord.id}.jpg`;
                
                ffmpeg(filePath)
                    .screenshots({
                        count: 1,
                        folder: 'uploads',
                        filename: `frame_${fileRecord.id}.jpg`,
                        timemarks: ['50%']
                    })
                    .on('end', async () => {
                        try {
                            // AI analysis of the extracted frame
                            const frameBuffer = fs.readFileSync(frameOutputPath);
                            const base64Frame = frameBuffer.toString('base64');
                            
                            const aiResponse = await openai.chat.completions.create({
                                model: "gpt-4-vision-preview",
                                messages: [
                                    {
                                        role: "user",
                                        content: [
                                            {
                                                type: "text",
                                                text: "Analyze this video frame and provide insights about the content, objects, people, setting, and overall theme. Respond in Hebrew."
                                            },
                                            {
                                                type: "image_url",
                                                image_url: {
                                                    url: `data:image/jpeg;base64,${base64Frame}`
                                                }
                                            }
                                        ]
                                    }
                                ],
                                max_tokens: 500
                            });

                            analysis.aiAnalysis = aiResponse.choices[0].message.content;
                            
                            // Clean up temporary frame
                            fs.unlinkSync(frameOutputPath);
                            
                            resolve(analysis);
                        } catch (aiError) {
                            console.error('AI analysis error:', aiError);
                            analysis.aiAnalysis = 'שגיאה בניתוח AI';
                            resolve(analysis);
                        }
                    })
                    .on('error', (ffmpegError) => {
                        console.error('FFmpeg screenshot error:', ffmpegError);
                        analysis.aiAnalysis = 'שגיאה בעיבוד וידאו';
                        resolve(analysis);
                    });

            } catch (error) {
                console.error('Video processing error:', error);
                reject(error);
            }
        });
    });
}

async function processImageFile(filePath, fileRecord) {
    try {
        console.log(`🖼️ Starting image analysis for ${fileRecord.name}...`);
        
        // Get image metadata
        const metadata = await sharp(filePath).metadata();
        
        // Read image for AI analysis
        const imageBuffer = fs.readFileSync(filePath);
        const base64Image = imageBuffer.toString('base64');
        const mimeType = `image/${metadata.format}`;
        
        // AI analysis
        const aiResponse = await openai.chat.completions.create({
            model: "gpt-4.1-mini",
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Analyze this image and describe what you see, including objects, people, colors, composition, and overall theme. Respond in Hebrew."
                        },
                        {
                            type: "image_url",
                            image_url: {
                                url: `data:${mimeType};base64,${base64Image}`
                            }
                        }
                    ]
                }
            ],
            max_tokens: 500
        });

        return {
            width: metadata.width,
            height: metadata.height,
            format: metadata.format,
            channels: metadata.channels,
            density: metadata.density,
            hasAlpha: metadata.hasAlpha,
            aiAnalysis: aiResponse.choices[0].message.content
        };
    } catch (error) {
        console.error('Image processing error:', error);
        return {
            aiAnalysis: 'שגיאה בניתוח תמונה'
        };
    }
}

async function processDocumentFile(filePath, fileRecord) {
    try {
        console.log(`📄 Starting document analysis for ${fileRecord.name}...`);
        
        // For now, just basic file info and AI analysis based on filename
        const stats = fs.statSync(filePath);
        
        const aiResponse = await openai.chat.completions.create({
            model: "gpt-4.1-mini",
            messages: [
                {
                    role: "user",
                    content: `Analyze this document filename and provide insights about what type of content it might contain: "${fileRecord.name}". Respond in Hebrew.`
                }
            ],
            max_tokens: 300
        });

        return {
            size: stats.size,
            lastModified: stats.mtime,
            aiAnalysis: aiResponse.choices[0].message.content
        };
    } catch (error) {
        console.error('Document processing error:', error);
        return {
            aiAnalysis: 'שגיאה בניתוח מסמך'
        };
    }
}

// API Routes

// Get all plans
app.get('/api/plans', (req, res) => {
    res.json(plans);
});

// Create new plan
app.post('/api/plans', (req, res) => {
    const { name, description } = req.body;
    const newPlan = {
        id: uuidv4(),
        name: name || 'תכנית חדשה',
        description: description || '',
        createdAt: new Date().toISOString(),
        files: []
    };
    plans.push(newPlan);
    res.json(newPlan);
});

// Upload files to a plan
app.post('/api/plans/:planId/files', upload.array('files'), async (req, res) => {
    const { planId } = req.params;
    const plan = plans.find(p => p.id === planId);
    
    if (!plan) {
        return res.status(404).json({ error: 'Plan not found' });
    }

    const uploadedFiles = [];

    for (const file of req.files) {
        const fileRecord = {
            id: uuidv4(),
            name: file.originalname,
            filename: file.filename,
            path: file.path,
            size: file.size,
            type: file.mimetype,
            status: 'pending',
            description: '',
            uploadedAt: new Date().toISOString(),
            dataUrl: `data:${file.mimetype};base64,${fs.readFileSync(file.path).toString('base64')}`
        };

        plan.files.push(fileRecord);
        uploadedFiles.push(fileRecord);

        // Process file asynchronously
        processFile(fileRecord, plan.id);
    }

    res.json(uploadedFiles);
});

async function processFile(fileRecord, planId) {
    try {
        // Update status to processing
        fileRecord.status = 'processing';
        
        let analysis = {};
        
        if (fileRecord.type.startsWith('video/')) {
            analysis = await processVideoFile(fileRecord.path, fileRecord);
        } else if (fileRecord.type.startsWith('image/')) {
            analysis = await processImageFile(fileRecord.path, fileRecord);
        } else {
            analysis = await processDocumentFile(fileRecord.path, fileRecord);
        }
        
        fileRecord.analysis = analysis;
        fileRecord.status = 'processed';
        fileRecord.processedAt = new Date().toISOString();
        
        console.log(`✅ Processed file: ${fileRecord.name}`);
    } catch (error) {
        console.error(`❌ Error processing file ${fileRecord.name}:`, error);
        fileRecord.status = 'error';
        fileRecord.error = error.message;
    }
}

// Update file
app.put('/api/plans/:planId/files/:fileId', (req, res) => {
    const { planId, fileId } = req.params;
    const plan = plans.find(p => p.id === planId);
    
    if (!plan) {
        return res.status(404).json({ error: 'Plan not found' });
    }
    
    const file = plan.files.find(f => f.id === fileId);
    if (!file) {
        return res.status(404).json({ error: 'File not found' });
    }
    
    Object.assign(file, req.body);
    res.json(file);
});

// Delete file
app.delete('/api/plans/:planId/files/:fileId', (req, res) => {
    const { planId, fileId } = req.params;
    const plan = plans.find(p => p.id === planId);
    
    if (!plan) {
        return res.status(404).json({ error: 'Plan not found' });
    }
    
    const fileIndex = plan.files.findIndex(f => f.id === fileId);
    if (fileIndex === -1) {
        return res.status(404).json({ error: 'File not found' });
    }
    
    const file = plan.files[fileIndex];
    
    // Delete physical file
    if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
    }
    
    plan.files.splice(fileIndex, 1);
    res.json({ success: true });
});

// Move file between plans
app.post('/api/plans/:fromPlanId/files/:fileId/move/:toPlanId', (req, res) => {
    const { fromPlanId, fileId, toPlanId } = req.params;
    
    const fromPlan = plans.find(p => p.id === fromPlanId);
    const toPlan = plans.find(p => p.id === toPlanId);
    
    if (!fromPlan || !toPlan) {
        return res.status(404).json({ error: 'Plan not found' });
    }
    
    const fileIndex = fromPlan.files.findIndex(f => f.id === fileId);
    if (fileIndex === -1) {
        return res.status(404).json({ error: 'File not found' });
    }
    
    const file = fromPlan.files.splice(fileIndex, 1)[0];
    toPlan.files.push(file);
    
    res.json({ success: true });
});

// Serve React app for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Riona AI Enhanced System running on port ${PORT}`);
    console.log(`🎥 FFmpeg path: ${ffmpegStatic}`);
    console.log(`🔍 FFprobe path: ${ffprobeStatic}`);
    console.log(`🤖 OpenAI API: ${process.env.OPENAI_API_KEY ? 'Configured' : 'Not configured'}`);
});

