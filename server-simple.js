import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import nodemailer from 'nodemailer';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 5,
  message: {
    success: false,
    error: 'Too many contact form submissions from this IP, please try again later.'
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Apply rate limiting to contact endpoint
app.use('/api/messages', limiter);

// In-memory storage (for development without MongoDB)
let messages = [];
let projects = [
  {
    _id: '1',
    title: "Chama Manager",
    description: "Web application to manage group savings, contributions, and loans for investment groups. Currently in planning phase.",
    tech: ["React", "Node.js", "Express", "MongoDB", "Tailwind CSS"],
    github: "#",
    liveDemo: "#",
    category: "Full Stack",
    status: "planning",
    featured: true,
    order: 1,
    createdAt: new Date()
  },
  {
    _id: '2',
    title: "Student Portal",
    description: "Comprehensive portal for students to access courses, assignments, and academic resources. Development starting soon.",
    tech: ["React", "Python", "Django", "PostgreSQL", "Bootstrap"],
    github: "#",
    liveDemo: "#",
    category: "Full Stack",
    status: "upcoming",
    featured: true,
    order: 2,
    createdAt: new Date()
  },
  {
    _id: '3',
    title: "Cybersecurity Learning Platform",
    description: "Interactive platform for learning cybersecurity concepts through hands-on labs and challenges.",
    tech: ["React", "Node.js", "Docker", "Linux", "Security Tools"],
    github: "#",
    liveDemo: "#",
    category: "Cybersecurity",
    status: "idea",
    featured: false,
    order: 3,
    createdAt: new Date()
  }
];

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Joe Portfolio backend is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    database: 'In-memory (MongoDB not configured)'
  });
});

// Get all projects
app.get('/api/projects', async (req, res) => {
  try {
    res.json({
      success: true,
      data: projects,
      count: projects.length
    });
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch projects'
    });
  }
});

// Get single project by ID
app.get('/api/projects/:id', async (req, res) => {
  try {
    const project = projects.find(p => p._id === req.params.id);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }
    
    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch project'
    });
  }
});

// Contact form endpoint
app.post('/api/messages', async (req, res) => {
  try {
    const { name, email, message } = req.body;

    // Validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: 'All fields are required: name, email, message'
      });
    }

    if (name.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Name must be at least 2 characters long'
      });
    }

    if (message.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Message must be at least 10 characters long'
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid email address'
      });
    }

    // Create test email account
    const testAccount = await nodemailer.createTestAccount();
    
    const transporter = nodemailer.createTransporter({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });

    // Save message to in-memory storage
    const newMessage = {
      _id: Date.now().toString(),
      name,
      email,
      message,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent') || 'Unknown',
      createdAt: new Date()
    };

    messages.push(newMessage);
    
    // Keep only last 100 messages to prevent memory issues
    if (messages.length > 100) {
      messages = messages.slice(-100);
    }

    // Send email
    const mailOptions = {
      from: `"Portfolio Contact" <${testAccount.user}>`,
      to: 'joenthiga678@gmail.com',
      subject: `New Portfolio Message from ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1E90FF;">New Contact Form Submission</h2>
          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px;">
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Message:</strong></p>
            <p style="background: white; padding: 15px; border-radius: 5px; border-left: 4px solid #1E90FF;">
              ${message.replace(/\n/g, '<br>')}
            </p>
          </div>
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            This message was sent from your portfolio website contact form.
          </p>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log('Contact form submission:', {
      messageId: newMessage._id,
      name,
      email: `${email.substring(0, 3)}...@...${email.split('@')[1]}`,
      messageLength: message.length,
      timestamp: newMessage.createdAt.toISOString()
    });

    res.json({
      success: true,
      message: 'Message sent successfully!',
      testMode: true,
      previewUrl: nodemailer.getTestMessageUrl(info),
      data: {
        id: newMessage._id,
        timestamp: newMessage.createdAt
      }
    });

  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send message. Please try again later.'
    });
  }
});

// Get messages (for testing)
app.get('/api/messages', (req, res) => {
  res.json({
    success: true,
    data: messages,
    count: messages.length
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
  console.log(`📍 Database: In-memory storage (MongoDB not used)`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📍 Test email previews: http://ethereal.email`);
});