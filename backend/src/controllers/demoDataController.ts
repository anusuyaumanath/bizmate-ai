import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  seedDemoData,
  clearDemoData,
  checkDemoDataExists,
} from '../services/demoDataService';
import Service from '../models/Service';
import Staff from '../models/Staff';
import Customer from '../models/Customer';
import Appointment from '../models/Appointment';
import Campaign from '../models/Campaign';
import mongoose from 'mongoose';

/**
 * POST /api/v1/demo-data/seed
 * Generates sample demo dataset for current business
 */
export const seedDemoDataController = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const result = await seedDemoData(businessId);
    return res.status(201).json({
      success: true,
      message: 'Demo data created successfully.',
      ...result,
    });
  } catch (err: any) {
    console.error('Seed demo data error:', err);
    const statusCode = err.message?.includes('already exists') ? 400 : 500;
    return res.status(statusCode).json({
      success: false,
      message: err.message || 'Failed to generate demo data',
    });
  }
};

/**
 * POST /api/v1/demo-data/clear
 * Clears demo records for current business safely
 */
export const clearDemoDataController = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user?.businessId;
    if (!businessId) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const result = await clearDemoData(businessId);
    return res.status(200).json({
      success: true,
      message: 'Demo data cleared successfully.',
      ...result,
    });
  } catch (err: any) {
    console.error('Clear demo data error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Failed to clear demo data',
    });
  }
};

/**
 * GET /api/v1/demo-data/status
 * Returns current demo data status and count for current business
 */
export const getDemoDataStatusController = async (req: AuthRequest, res: Response) => {
  try {
    const businessIdStr = req.user?.businessId;
    if (!businessIdStr) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const businessId = new mongoose.Types.ObjectId(businessIdStr);
    const [services, staff, customers, appointments, campaigns] = await Promise.all([
      Service.countDocuments({ businessId, isDemoData: true }),
      Staff.countDocuments({ businessId, isDemoData: true }),
      Customer.countDocuments({ businessId, isDemoData: true }),
      Appointment.countDocuments({ businessId, isDemoData: true }),
      Campaign.countDocuments({ businessId, isDemoData: true }),
    ]);

    const hasDemoData = services > 0 || staff > 0 || customers > 0 || appointments > 0 || campaigns > 0;

    return res.status(200).json({
      success: true,
      hasDemoData,
      counts: {
        services,
        staff,
        customers,
        appointments,
        campaigns,
      },
    });
  } catch (err: any) {
    console.error('Get demo data status error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Failed to get demo data status',
    });
  }
};
