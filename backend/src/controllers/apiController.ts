import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Customer from '../models/Customer';
import Service from '../models/Service';
import Staff from '../models/Staff';
import Appointment from '../models/Appointment';

// --- CUSTOMERS ---
export const getCustomers = async (req: AuthRequest, res: Response) => {
  try {
    const customers = await Customer.find({ businessId: req.user?.businessId }).sort({ createdAt: -1 });
    res.json(customers);
  } catch (err: any) {
    res.status(500).send('Server Error');
  }
};

export const createCustomer = async (req: AuthRequest, res: Response) => {
  try {
    const customer = new Customer({ ...req.body, businessId: req.user?.businessId });
    await customer.save();
    res.json(customer);
  } catch (err: any) {
    res.status(500).send('Server Error');
  }
};

// Helper to keep customer metrics synchronized with appointment reality
export const syncCustomerMetrics = async (customerId: any, businessId: any) => {
  if (!customerId || !businessId) return;

  const appts = await Appointment.find({ customerId, businessId });
  const completedAppts = appts.filter((a) => a.status === 'Completed');
  const totalVisits = completedAppts.length;
  const totalSpending = completedAppts.reduce((sum, a) => sum + (a.price || 0), 0);

  // Latest completed appointment
  let lastVisit: Date | undefined = undefined;
  if (completedAppts.length > 0) {
    const sorted = [...completedAppts].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    lastVisit = new Date(sorted[0].date);
  }

  // Next upcoming confirmed/pending appointment
  const now = new Date();
  const upcomingAppts = appts
    .filter((a) => (a.status === 'Confirmed' || a.status === 'Pending') && new Date(a.date) >= now)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const nextAppointment = upcomingAppts.length > 0 ? new Date(upcomingAppts[0].date) : undefined;

  await Customer.findOneAndUpdate(
    { _id: customerId, businessId },
    {
      $set: {
        totalVisits,
        totalSpending,
        lastVisit,
        lastVisitDate: lastVisit,
        nextAppointment,
      },
    }
  );
};

export const updateCustomer = async (req: AuthRequest, res: Response) => {
  try {
    const updateData = { ...req.body };
    delete updateData.businessId;
    delete updateData._id;

    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, businessId: req.user?.businessId },
      { $set: updateData },
      { new: true }
    );
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (err: any) {
    res.status(500).send('Server Error');
  }
};

export const deleteCustomer = async (req: AuthRequest, res: Response) => {
  try {
    const customer = await Customer.findOneAndDelete({ _id: req.params.id, businessId: req.user?.businessId });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    // Clean up associated appointments to prevent orphaned records
    await Appointment.deleteMany({ customerId: req.params.id, businessId: req.user?.businessId });

    res.json({ message: 'Customer removed' });
  } catch (err: any) {
    res.status(500).send('Server Error');
  }
};

// --- SERVICES ---
export const getServices = async (req: AuthRequest, res: Response) => {
  try {
    const { status, activeOnly } = req.query;
    const query: any = { businessId: req.user?.businessId };

    if (activeOnly === 'true' || status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const services = await Service.find(query).sort({ category: 1, name: 1 });
    res.json(services);
  } catch (err: any) {
    console.error('Get services error:', err);
    res.status(500).send('Server Error');
  }
};

export const getServiceById = async (req: AuthRequest, res: Response) => {
  try {
    const service = await Service.findOne({ _id: req.params.id, businessId: req.user?.businessId });
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const totalBookings = await Appointment.countDocuments({
      serviceId: service._id,
      businessId: req.user?.businessId
    });

    res.json({ ...service.toObject(), totalBookings });
  } catch (err: any) {
    console.error('Get service by id error:', err);
    res.status(500).send('Server Error');
  }
};

export const createService = async (req: AuthRequest, res: Response) => {
  try {
    const { name, category, price, duration, description, isActive } = req.body;
    if (!name || price === undefined || !duration) {
      return res.status(400).json({ message: 'Service name, price, and duration are required' });
    }

    const service = new Service({
      businessId: req.user?.businessId,
      name,
      category: category || 'General',
      price: Number(price),
      duration: Number(duration),
      description: description || '',
      isActive: isActive !== undefined ? isActive : true
    });

    await service.save();
    res.status(201).json(service);
  } catch (err: any) {
    console.error('Create service error:', err);
    res.status(500).json({ message: err.message || 'Server Error creating service' });
  }
};

export const updateService = async (req: AuthRequest, res: Response) => {
  try {
    const updateData = { ...req.body };
    delete updateData.businessId;
    delete updateData._id;

    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, businessId: req.user?.businessId },
      { $set: updateData },
      { new: true }
    );

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.json(service);
  } catch (err: any) {
    console.error('Update service error:', err);
    res.status(500).json({ message: 'Server Error updating service' });
  }
};

export const deleteService = async (req: AuthRequest, res: Response) => {
  try {
    const service = await Service.findOne({ _id: req.params.id, businessId: req.user?.businessId });
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    // Check if existing appointments reference this service
    const hasAppointments = await Appointment.exists({
      serviceId: req.params.id,
      businessId: req.user?.businessId
    });

    if (hasAppointments) {
      // Soft-deactivate to prevent breaking appointment histories
      service.isActive = false;
      await service.save();
      return res.json({
        message: 'Service deactivated because existing appointments reference it.',
        softDeleted: true,
        service
      });
    }

    await Service.findOneAndDelete({ _id: req.params.id, businessId: req.user?.businessId });
    res.json({ message: 'Service removed successfully', id: req.params.id, softDeleted: false });
  } catch (err: any) {
    console.error('Delete service error:', err);
    res.status(500).json({ message: 'Server Error deleting service' });
  }
};

// --- STAFF ---
export const getStaff = async (req: AuthRequest, res: Response) => {
  try {
    const { status, activeOnly } = req.query;
    const query: any = { businessId: req.user?.businessId };

    if (activeOnly === 'true' || status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const staff = await Staff.find(query).sort({ name: 1 });
    res.json(staff);
  } catch (err: any) {
    console.error('Get staff error:', err);
    res.status(500).send('Server Error');
  }
};

export const getStaffById = async (req: AuthRequest, res: Response) => {
  try {
    const staff = await Staff.findOne({ _id: req.params.id, businessId: req.user?.businessId });
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    // Compute live appointment statistics for this staff member
    const appointments = await Appointment.find({ staffId: staff._id, businessId: req.user?.businessId });
    const totalAppointments = appointments.length;
    const completedAppointments = appointments.filter(a => a.status === 'Completed').length;
    const cancelledAppointments = appointments.filter(a => a.status === 'Cancelled').length;
    const revenueGenerated = appointments
      .filter(a => a.status === 'Completed' || a.status === 'Confirmed')
      .reduce((sum, a) => sum + (a.price || 0), 0);

    res.json({
      ...staff.toObject(),
      stats: {
        totalAppointments,
        completedAppointments,
        cancelledAppointments,
        revenueGenerated
      }
    });
  } catch (err: any) {
    console.error('Get staff by id error:', err);
    res.status(500).send('Server Error');
  }
};

export const getStaffAppointments = async (req: AuthRequest, res: Response) => {
  try {
    const appointments = await Appointment.find({
      staffId: req.params.id,
      businessId: req.user?.businessId
    })
      .populate('customerId', 'name phone email')
      .populate('serviceId', 'name price duration category')
      .sort({ date: -1, startTime: 1 });

    res.json(appointments);
  } catch (err: any) {
    console.error('Get staff appointments error:', err);
    res.status(500).send('Server Error');
  }
};

export const createStaff = async (req: AuthRequest, res: Response) => {
  try {
    const { name, role, phone, email, specialization, workingHours, isActive } = req.body;
    if (!name || !role) {
      return res.status(400).json({ message: 'Staff name and role are required' });
    }

    const staff = new Staff({
      businessId: req.user?.businessId,
      name,
      role,
      phone: phone || '',
      email: email || '',
      specialization: specialization || '',
      workingHours: workingHours || null,
      isActive: isActive !== undefined ? isActive : true
    });

    await staff.save();
    res.status(201).json(staff);
  } catch (err: any) {
    console.error('Create staff error:', err);
    res.status(500).json({ message: err.message || 'Server Error creating staff' });
  }
};

export const updateStaff = async (req: AuthRequest, res: Response) => {
  try {
    const updateData = { ...req.body };
    delete updateData.businessId;
    delete updateData._id;

    const staff = await Staff.findOneAndUpdate(
      { _id: req.params.id, businessId: req.user?.businessId },
      { $set: updateData },
      { new: true }
    );

    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    res.json(staff);
  } catch (err: any) {
    console.error('Update staff error:', err);
    res.status(500).json({ message: 'Server Error updating staff' });
  }
};

export const deleteStaff = async (req: AuthRequest, res: Response) => {
  try {
    const staff = await Staff.findOne({ _id: req.params.id, businessId: req.user?.businessId });
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    const hasAppointments = await Appointment.exists({
      staffId: req.params.id,
      businessId: req.user?.businessId
    });

    if (hasAppointments) {
      staff.isActive = false;
      await staff.save();
      return res.json({
        message: 'Staff member deactivated because existing appointments reference them.',
        softDeleted: true,
        staff
      });
    }

    await Staff.findOneAndDelete({ _id: req.params.id, businessId: req.user?.businessId });
    res.json({ message: 'Staff member removed successfully', id: req.params.id, softDeleted: false });
  } catch (err: any) {
    console.error('Delete staff error:', err);
    res.status(500).json({ message: 'Server Error deleting staff' });
  }
};

// Helper: convert "HH:mm" time string to minutes from start of day
const parseTimeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
};

// Helper: validate whether appointment time falls within staff working schedule
const validateStaffSchedule = (
  staff: any,
  date: string | Date,
  startTime: string,
  duration: number
): { isValid: boolean; reason?: string } => {
  if (!staff || !staff.workingHours) {
    return { isValid: true };
  }

  let schedule = staff.workingHours;
  if (typeof schedule === 'string') {
    try {
      schedule = JSON.parse(schedule);
    } catch {
      return { isValid: true };
    }
  }

  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const d = new Date(date);
  // Get day name using both UTC and local fallback
  const dayName = dayNames[d.getUTCDay()] || dayNames[d.getDay()];
  const capitalizedDay = dayName.charAt(0).toUpperCase() + dayName.slice(1);

  const dayConfig = schedule[dayName.toLowerCase()] || schedule[dayName];
  if (!dayConfig) {
    return { isValid: true };
  }

  if (dayConfig.isWorking === false) {
    return {
      isValid: false,
      reason: `⚠️ ${staff.name} is scheduled OFF on ${capitalizedDay}s.`
    };
  }

  if (dayConfig.startTime && dayConfig.endTime) {
    const reqStart = parseTimeToMinutes(startTime);
    const reqEnd = reqStart + Number(duration);
    const shiftStart = parseTimeToMinutes(dayConfig.startTime);
    const shiftEnd = parseTimeToMinutes(dayConfig.endTime);

    if (reqStart < shiftStart || reqEnd > shiftEnd) {
      return {
        isValid: false,
        reason: `⚠️ Selected time slot (${startTime} - ${Math.floor(reqEnd/60)}:${String(reqEnd%60).padStart(2,'0')}) is outside ${staff.name}'s working hours on ${capitalizedDay} (${dayConfig.startTime} - ${dayConfig.endTime}).`
      };
    }
  }

  return { isValid: true };
};

// Helper: check staff booking conflict on a given date and time range
const checkStaffConflict = async (
  businessId: any,
  staffId: any,
  date: string | Date,
  startTime: string,
  duration: number,
  excludeAppointmentId?: string
): Promise<{ hasConflict: boolean; conflictingWith?: string }> => {
  const reqStart = parseTimeToMinutes(startTime);
  const reqEnd = reqStart + Number(duration);

  const targetDate = new Date(date);
  const startOfDay = new Date(targetDate);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const query: any = {
    businessId,
    staffId,
    date: { $gte: startOfDay, $lte: endOfDay },
    status: { $ne: 'Cancelled' }
  };

  if (excludeAppointmentId) {
    query._id = { $ne: excludeAppointmentId };
  }

  const existingAppointments = await Appointment.find(query)
    .populate('customerId', 'name')
    .populate('serviceId', 'name');

  for (const appt of existingAppointments) {
    const existingStart = parseTimeToMinutes(appt.startTime);
    const existingEnd = existingStart + Number(appt.duration);

    if (reqStart < existingEnd && reqEnd > existingStart) {
      const custName = (appt.customerId as any)?.name || 'Existing Customer';
      return {
        hasConflict: true,
        conflictingWith: `${appt.startTime} (${appt.duration} mins) for ${custName}`
      };
    }
  }

  return { hasConflict: false };
};

// --- APPOINTMENTS ---
export const checkAvailability = async (req: AuthRequest, res: Response) => {
  try {
    const { staffId, date, startTime, duration, excludeId } = req.query;

    if (!staffId || !date || !startTime || !duration) {
      return res.status(400).json({ message: 'Missing required availability parameters' });
    }

    // Check if staff exists and belongs to this business
    const staff = await Staff.findOne({ _id: staffId as string, businessId: req.user?.businessId });
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found for this business' });
    }

    if (!staff.isActive) {
      return res.json({ available: false, reason: 'This staff member is currently marked inactive.' });
    }

    // Check staff working hours schedule
    const scheduleCheck = validateStaffSchedule(staff, date as string, startTime as string, Number(duration));
    if (!scheduleCheck.isValid) {
      return res.json({ available: false, reason: scheduleCheck.reason });
    }

    const conflict = await checkStaffConflict(
      req.user?.businessId,
      staffId as string,
      date as string,
      startTime as string,
      Number(duration),
      excludeId as string
    );

    if (conflict.hasConflict) {
      return res.json({
        available: false,
        reason: `⚠️ This staff member is already booked during this time (${conflict.conflictingWith}).`
      });
    }

    res.json({ available: true, message: 'Time slot is available.' });
  } catch (err: any) {
    console.error('Availability check error:', err);
    res.status(500).json({ message: 'Server Error checking availability' });
  }
};

export const getAppointments = async (req: AuthRequest, res: Response) => {
  try {
    const { date, startDate, endDate, status, staffId, serviceId } = req.query;
    const query: any = { businessId: req.user?.businessId };

    if (date) {
      const targetDate = new Date(date as string);
      const startOfDay = new Date(targetDate);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setUTCHours(23, 59, 59, 999);
      query.date = { $gte: startOfDay, $lte: endOfDay };
    } else if (startDate && endDate) {
      const start = new Date(startDate as string);
      start.setUTCHours(0, 0, 0, 0);
      const end = new Date(endDate as string);
      end.setUTCHours(23, 59, 59, 999);
      query.date = { $gte: start, $lte: end };
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (staffId && staffId !== 'all') {
      query.staffId = staffId;
    }

    if (serviceId && serviceId !== 'all') {
      query.serviceId = serviceId;
    }

    const appointments = await Appointment.find(query)
      .populate('customerId', 'name phone email')
      .populate('serviceId', 'name price duration category')
      .populate('staffId', 'name role specialization isActive')
      .sort({ date: 1, startTime: 1 });

    res.json(appointments);
  } catch (err: any) {
    console.error('Get appointments error:', err);
    res.status(500).send('Server Error');
  }
};

export const getAppointmentById = async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      businessId: req.user?.businessId
    })
      .populate('customerId', 'name phone email')
      .populate('serviceId', 'name price duration category')
      .populate('staffId', 'name role specialization isActive');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json(appointment);
  } catch (err: any) {
    console.error('Get appointment by id error:', err);
    res.status(500).send('Server Error');
  }
};

export const createAppointment = async (req: AuthRequest, res: Response) => {
  try {
    const { customerId, serviceId, staffId, date, startTime, duration, price, status, notes } = req.body;

    // Verify tenant ownership of related entities
    const [customer, service, staff] = await Promise.all([
      Customer.findOne({ _id: customerId, businessId: req.user?.businessId }),
      Service.findOne({ _id: serviceId, businessId: req.user?.businessId }),
      Staff.findOne({ _id: staffId, businessId: req.user?.businessId })
    ]);

    if (!customer) {
      return res.status(400).json({ message: 'Selected customer not found in your business' });
    }
    if (!service) {
      return res.status(400).json({ message: 'Selected service not found in your business' });
    }
    if (!staff) {
      return res.status(400).json({ message: 'Selected staff member not found in your business' });
    }
    if (!staff.isActive) {
      return res.status(400).json({ message: 'Selected staff member is currently inactive' });
    }

    // Check staff working hours schedule
    const scheduleCheck = validateStaffSchedule(staff, date, startTime, duration || service.duration);
    if (!scheduleCheck.isValid) {
      return res.status(400).json({ message: scheduleCheck.reason });
    }

    // Check staff availability / conflict
    const conflict = await checkStaffConflict(
      req.user?.businessId,
      staffId,
      date,
      startTime,
      duration || service.duration
    );

    if (conflict.hasConflict) {
      return res.status(400).json({
        message: `⚠️ This staff member is already booked during this time (${conflict.conflictingWith}).`
      });
    }

    const appointment = new Appointment({
      businessId: req.user?.businessId,
      customerId,
      serviceId,
      staffId,
      date: new Date(date),
      startTime,
      duration: duration || service.duration,
      price: price !== undefined ? price : service.price,
      status: status || 'Pending',
      notes: notes || ''
    });

    await appointment.save();

    // Populate and return
    const populated = await Appointment.findById(appointment._id)
      .populate('customerId', 'name phone email')
      .populate('serviceId', 'name price duration category')
      .populate('staffId', 'name role specialization isActive');

    // Synchronize customer metrics with appointment data
    await syncCustomerMetrics(customerId, req.user?.businessId);

    res.status(201).json(populated);
  } catch (err: any) {
    console.error('Create appointment error:', err);
    res.status(500).json({ message: err.message || 'Server Error creating appointment' });
  }
};

export const updateAppointment = async (req: AuthRequest, res: Response) => {
  try {
    const existing = await Appointment.findOne({ _id: req.params.id, businessId: req.user?.businessId });
    if (!existing) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const { customerId, serviceId, staffId, date, startTime, duration, price, status, notes } = req.body;

    const newStaffId = staffId || existing.staffId;
    const newDate = date || existing.date;
    const newStartTime = startTime || existing.startTime;
    const newDuration = duration !== undefined ? duration : existing.duration;
    const newStatus = status || existing.status;

    // Check availability only if scheduling parameters changed or appointment is being uncancelled
    if (
      newStatus !== 'Cancelled' &&
      (staffId || date || startTime || duration || existing.status === 'Cancelled')
    ) {
      const assignedStaff = await Staff.findOne({ _id: newStaffId, businessId: req.user?.businessId });
      if (assignedStaff) {
        const scheduleCheck = validateStaffSchedule(assignedStaff, newDate, newStartTime, newDuration);
        if (!scheduleCheck.isValid) {
          return res.status(400).json({ message: scheduleCheck.reason });
        }
      }

      const conflict = await checkStaffConflict(
        req.user?.businessId,
        newStaffId,
        newDate,
        newStartTime,
        newDuration,
        existing._id.toString()
      );

      if (conflict.hasConflict) {
        return res.status(400).json({
          message: `⚠️ This staff member is already booked during this time (${conflict.conflictingWith}).`
        });
      }
    }

    // Verify tenant ownership of updated relations if passed
    if (customerId && customerId !== existing.customerId.toString()) {
      const cust = await Customer.findOne({ _id: customerId, businessId: req.user?.businessId });
      if (!cust) return res.status(400).json({ message: 'Customer not found' });
      existing.customerId = customerId;
    }
    if (serviceId && serviceId !== existing.serviceId.toString()) {
      const srv = await Service.findOne({ _id: serviceId, businessId: req.user?.businessId });
      if (!srv) return res.status(400).json({ message: 'Service not found' });
      existing.serviceId = serviceId;
    }
    if (staffId && staffId !== existing.staffId.toString()) {
      const stf = await Staff.findOne({ _id: staffId, businessId: req.user?.businessId, isActive: true });
      if (!stf) return res.status(400).json({ message: 'Active staff member not found' });
      existing.staffId = staffId;
    }

    if (date) existing.date = new Date(date);
    if (startTime) existing.startTime = startTime;
    if (duration !== undefined) existing.duration = Number(duration);
    if (price !== undefined) existing.price = Number(price);
    if (status) existing.status = status;
    if (notes !== undefined) existing.notes = notes;

    await existing.save();

    // Synchronize customer metrics with updated appointment data
    await syncCustomerMetrics(existing.customerId, req.user?.businessId);
    if (customerId && customerId !== existing.customerId.toString()) {
      await syncCustomerMetrics(customerId, req.user?.businessId);
    }

    const populated = await Appointment.findById(existing._id)
      .populate('customerId', 'name phone email')
      .populate('serviceId', 'name price duration category')
      .populate('staffId', 'name role specialization isActive');

    res.json(populated);
  } catch (err: any) {
    console.error('Update appointment error:', err);
    res.status(500).json({ message: err.message || 'Server Error updating appointment' });
  }
};

export const deleteAppointment = async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await Appointment.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user?.businessId
    });

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Synchronize customer metrics after appointment removal
    await syncCustomerMetrics(appointment.customerId, req.user?.businessId);

    res.json({ message: 'Appointment removed successfully', id: req.params.id });
  } catch (err: any) {
    console.error('Delete appointment error:', err);
    res.status(500).json({ message: 'Server Error deleting appointment' });
  }
};

// --- ONBOARDING BATCH CREATE ---
export const onboardingBatch = async (req: AuthRequest, res: Response) => {
  try {
    const { services, staff } = req.body;
    
    if (services && services.length > 0) {
      const servicesWithBiz = services.map((s: any) => ({ ...s, businessId: req.user?.businessId }));
      await Service.insertMany(servicesWithBiz);
    }
    
    if (staff && staff.length > 0) {
      const staffWithBiz = staff.map((s: any) => ({ ...s, businessId: req.user?.businessId }));
      await Staff.insertMany(staffWithBiz);
    }

    res.json({ message: 'Onboarding data saved successfully' });
  } catch (err: any) {
    res.status(500).send('Server Error');
  }
};
