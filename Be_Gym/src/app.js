import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import packageRoutes from './routes/packageRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import revenueRoutes from './routes/revenueRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import { errorHandler } from './middlewares/errorHandler.js';

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', time: new Date() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/pt/schedules', scheduleRoutes);
app.use('/api/revenue', revenueRoutes);
app.use('/api/attendance', attendanceRoutes);

// Error Handler
app.use(errorHandler);

export default app;
