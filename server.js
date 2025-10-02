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

// In-memory storage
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
    environment: process.env.NODE_ENV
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

// REAL EMAIL CONTACT FORM
app.post('/api/messages', async (req, res) => {
  console.log('📨 CONTACT FORM RECEIVED');
  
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

    console.log('✅ Validation passed, sending REAL email...');

    // Check if Gmail credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('❌ Gmail credentials not configured');
      return res.status(500).json({
        success: false,
        error: 'Email service not configured'
      });
    }

    // Create Gmail transporter
    const transporter = nodemailer.createTransporter({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // Save message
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

    // Send REAL email to your Gmail
    const mailOptions = {
      from: `"Joe Portfolio Website" <${process.env.EMAIL_USER}>`,
      to: 'joenthiga678@gmail.com', // Send to YOURSELF
      replyTo: email, // So you can reply directly to the person
      subject: `New Portfolio Message from ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
          <div style="background: linear-gradient(135deg, #1E90FF, #00BFFF); padding: 30px; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 28px;">🚀 New Portfolio Message</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">You have a new contact form submission</p>
          </div>
          
          <div style="padding: 30px;">
            <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; border-left: 4px solid #1E90FF;">
              <h3 style="color: #1E90FF; margin-top: 0;">Contact Details</h3>
              
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #333; width: 100px;">Name:</td>
                  <td style="padding: 8px 0; color: #555;">${name}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #333;">Email:</td>
                  <td style="padding: 8px 0; color: #555;">
                    <a href="mailto:${email}" style="color: #1E90FF; text-decoration: none;">${email}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #333; vertical-align: top;">Message:</td>
                  <td style="padding: 8px 0; color: #555;">
                    <div style="background: white; padding: 15px; border-radius: 5px; border: 1px solid #e0e0e0; margin-top: 5px;">
                      ${message.replace(/\n/g, '<br>')}
                    </div>
                  </td>
                </tr>
              </table>
            </div>
            
            <div style="margin-top: 20px; padding: 15px; background: #fff3cd; border-radius: 5px; border: 1px solid #ffeaa7;">
              <p style="margin: 0; color: #856404; font-size: 14px;">
                <strong>💡 Quick Action:</strong> 
                <a href="mailto:${email}?subject=Re: Your portfolio message" style="color: #1E90FF;">Click here to reply directly to ${name}</a>
              </p>
            </div>
          </div>
          
          <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #e0e0e0;">
            <p style="margin: 0; color: #666; font-size: 12px;">
              This message was sent from your portfolio website contact form on ${new Date().toLocaleString()}
            </p>
          </div>
        </div>
      `
    };

    console.log('📤 Sending REAL email to Gmail...');
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ REAL EMAIL SENT! Message ID:', info.messageId);
    console.log('📧 Email delivered to: joenthiga678@gmail.com');

    res.json({
      success: true,
      message: 'Message sent successfully! I will get back to you soon.',
      data: {
        id: newMessage._id,
        timestamp: newMessage.createdAt
      }
    });

  } catch (error) {
    console.error('❌ ERROR sending email:', error);
    
    // More specific error messages
    if (error.code === 'EAUTH') {
      return res.status(500).json({
        success: false,
        error: 'Email authentication failed. Please check Gmail configuration.'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to send message. Please try again later.'
    });
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Error handling
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log('🚀 Joe Portfolio Backend - REAL EMAILS!');
  console.log('='.repeat(50));
  console.log(`📍 Port: ${PORT}`);
  console.log(`📍 Emails will go to: joenthiga678@gmail.com`);
  console.log('='.repeat(50));
});