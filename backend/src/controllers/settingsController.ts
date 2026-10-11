import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middleware/auth';
import Business from '../models/Business';
import User from '../models/User';

// Default schedule fallback helper
const getDefaultWeeklySchedule = () => ({
  monday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  tuesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  wednesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  thursday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  friday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
  saturday: { isWorking: true, startTime: '09:00', endTime: '17:00' },
  sunday: { isWorking: false, startTime: '10:00', endTime: '16:00' },
});

// GET /api/v1/settings
export const getSettings = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const userId = req.user!.id;

    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: 'Business profile not found' });
    }

    const user = await User.findById(userId).select('-password');

    const settingsData = {
      profile: {
        name: business.name || '',
        ownerName: business.ownerName || user?.name || '',
        type: business.type || 'Salon',
        phone: business.phone || user?.phone || '',
        email: business.email || user?.email || '',
        address: business.address || '',
        city: business.city || '',
        state: business.state || '',
        postalCode: business.postalCode || '',
        website: business.website || '',
        description: business.description || '',
      },
      workingHours: business.weeklySchedule || getDefaultWeeklySchedule(),
      appointmentSettings: business.appointmentSettings || {
        bufferTime: 15,
        bookingLeadTime: 2,
        cancellationWindow: 24,
        autoConfirm: true,
      },
      notificationSettings: business.notificationSettings || {
        emailNotifications: true,
        smsNotifications: true,
        appointmentReminders: true,
        inactiveCustomerAlerts: true,
      },
      aiPreferences: business.aiPreferences || {
        tone: 'Friendly',
        autoSuggestions: true,
        autoCampaigns: false,
      },
      subscription: business.subscription || {
        plan: 'Free / Demo',
        status: 'Demo Mode',
        renewalDate: null,
      },
      account: {
        id: user?._id,
        name: user?.name || '',
        email: user?.email || '',
        role: user?.role || 'owner',
      },
    };

    res.json(settingsData);
  } catch (err: any) {
    console.error('Error fetching settings:', err);
    res.status(500).json({ message: 'Failed to fetch settings' });
  }
};

// PUT /api/v1/settings/profile
export const updateBusinessProfile = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const {
      name,
      ownerName,
      type,
      phone,
      email,
      address,
      city,
      state,
      postalCode,
      website,
      description,
    } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Business name is required' });
    }

    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    business.name = name.trim();
    if (ownerName !== undefined) business.ownerName = ownerName.trim();
    if (type !== undefined) business.type = type.trim();
    if (phone !== undefined) business.phone = phone.trim();
    if (email !== undefined) business.email = email.trim();
    if (address !== undefined) business.address = address.trim();
    if (city !== undefined) business.city = city.trim();
    if (state !== undefined) business.state = state.trim();
    if (postalCode !== undefined) business.postalCode = postalCode.trim();
    if (website !== undefined) business.website = website.trim();
    if (description !== undefined) business.description = description.trim();

    await business.save();

    res.json({ message: 'Business profile updated successfully', profile: business });
  } catch (err: any) {
    console.error('Error updating business profile:', err);
    res.status(500).json({ message: 'Failed to update business profile' });
  }
};

// PUT /api/v1/settings/working-hours
export const updateWorkingHours = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { weeklySchedule } = req.body;

    if (!weeklySchedule || typeof weeklySchedule !== 'object') {
      return res.status(400).json({ message: 'Invalid working hours schedule data' });
    }

    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    business.weeklySchedule = weeklySchedule;
    business.markModified('weeklySchedule');
    await business.save();

    res.json({ message: 'Working hours updated successfully', workingHours: business.weeklySchedule });
  } catch (err: any) {
    console.error('Error updating working hours:', err);
    res.status(500).json({ message: 'Failed to update working hours' });
  }
};

// PUT /api/v1/settings/appointment-rules
export const updateAppointmentSettings = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { bufferTime, bookingLeadTime, cancellationWindow, autoConfirm } = req.body;

    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    business.appointmentSettings = {
      bufferTime: Number(bufferTime) || 15,
      bookingLeadTime: Number(bookingLeadTime) || 2,
      cancellationWindow: Number(cancellationWindow) || 24,
      autoConfirm: Boolean(autoConfirm),
    };

    business.markModified('appointmentSettings');
    await business.save();

    res.json({ message: 'Appointment settings updated successfully', appointmentSettings: business.appointmentSettings });
  } catch (err: any) {
    console.error('Error updating appointment settings:', err);
    res.status(500).json({ message: 'Failed to update appointment settings' });
  }
};

// PUT /api/v1/settings/notifications
export const updateNotificationSettings = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { emailNotifications, smsNotifications, appointmentReminders, inactiveCustomerAlerts } = req.body;

    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    business.notificationSettings = {
      emailNotifications: Boolean(emailNotifications),
      smsNotifications: Boolean(smsNotifications),
      appointmentReminders: Boolean(appointmentReminders),
      inactiveCustomerAlerts: Boolean(inactiveCustomerAlerts),
    };

    business.markModified('notificationSettings');
    await business.save();

    res.json({ message: 'Notification preferences updated successfully', notificationSettings: business.notificationSettings });
  } catch (err: any) {
    console.error('Error updating notification settings:', err);
    res.status(500).json({ message: 'Failed to update notification settings' });
  }
};

// PUT /api/v1/settings/ai-preferences
export const updateAiPreferences = async (req: AuthRequest, res: Response) => {
  try {
    const businessId = req.user!.businessId;
    const { tone, autoSuggestions, autoCampaigns } = req.body;

    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    business.aiPreferences = {
      tone: tone || 'Friendly',
      autoSuggestions: Boolean(autoSuggestions),
      autoCampaigns: Boolean(autoCampaigns),
    };

    business.markModified('aiPreferences');
    await business.save();

    res.json({ message: 'AI preferences updated successfully', aiPreferences: business.aiPreferences });
  } catch (err: any) {
    console.error('Error updating AI preferences:', err);
    res.status(500).json({ message: 'Failed to update AI preferences' });
  }
};

// POST /api/v1/settings/change-password
export const changePassword = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All password fields are required' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New password and confirm password do not match' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password || '');
    if (!isMatch) {
      return res.status(400).json({ message: 'Incorrect current password' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err: any) {
    console.error('Error changing password:', err);
    res.status(500).json({ message: 'Failed to change password' });
  }
};
