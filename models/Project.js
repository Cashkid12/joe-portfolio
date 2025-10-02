import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Project title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Project description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  tech: [{
    type: String,
    trim: true
  }],
  github: {
    type: String,
    trim: true
  },
  liveDemo: {
    type: String,
    trim: true
  },
  image: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Full Stack', 'Frontend', 'Backend', 'Cybersecurity', 'Mobile'],
    default: 'Full Stack'
  },
  status: {
    type: String,
    enum: ['planning', 'development', 'completed', 'upcoming', 'idea'],
    default: 'planning'
  },
  featured: {
    type: Boolean,
    default: false
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for better query performance
projectSchema.index({ category: 1, status: 1 });
projectSchema.index({ featured: -1, order: -1 });

export default mongoose.model('Project', projectSchema);