import mongoose from 'mongoose';
import Service, { IService } from '../models/Service';
import Staff, { IStaff } from '../models/Staff';
import Customer, { ICustomer } from '../models/Customer';
import Appointment, { IAppointment } from '../models/Appointment';
import Campaign from '../models/Campaign';

export interface SeedResult {
  servicesCreated: number;
  staffCreated: number;
  customersCreated: number;
  appointmentsCreated: number;
  campaignsCreated: number;
}

export interface ClearResult {
  servicesDeleted: number;
  staffDeleted: number;
  customersDeleted: number;
  appointmentsDeleted: number;
  campaignsDeleted: number;
}

/**
 * Checks if demo data currently exists for the specified business
 */
export const checkDemoDataExists = async (businessId: string | mongoose.Types.ObjectId): Promise<boolean> => {
  const bId = new mongoose.Types.ObjectId(businessId);
  const [servicesCount, staffCount, customersCount, appointmentsCount, campaignsCount] = await Promise.all([
    Service.countDocuments({ businessId: bId, isDemoData: true }),
    Staff.countDocuments({ businessId: bId, isDemoData: true }),
    Customer.countDocuments({ businessId: bId, isDemoData: true }),
    Appointment.countDocuments({ businessId: bId, isDemoData: true }),
    Campaign.countDocuments({ businessId: bId, isDemoData: true }),
  ]);

  return servicesCount > 0 || staffCount > 0 || customersCount > 0 || appointmentsCount > 0 || campaignsCount > 0;
};

/**
 * Seeds realistic demo data for the current authenticated business
 */
export const seedDemoData = async (businessIdStr: string): Promise<SeedResult> => {
  const businessId = new mongoose.Types.ObjectId(businessIdStr);

  // 1. Prevent duplicate demo records when seeding repeatedly
  // Safely clear any previous demo records for this business first
  const alreadyExists = await checkDemoDataExists(businessId);
  if (alreadyExists) {
    await clearDemoData(businessIdStr);
  }

  // 2. Define 8 Demo Services
  const demoServicesData = [
    {
      businessId,
      name: 'Haircut',
      category: 'Hair',
      price: 35,
      duration: 30,
      description: 'Precision haircut with wash, blowout, and personalized styling.',
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Hair Spa',
      category: 'Hair Treatment',
      price: 75,
      duration: 60,
      description: 'Deep conditioning scalp massage and nourishing argan oil infusion.',
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Facial',
      category: 'Skin Care',
      price: 65,
      duration: 60,
      description: 'Hydrating European facial with organic botanical mask and ultrasonic cleanse.',
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Hair Coloring',
      category: 'Color',
      price: 110,
      duration: 90,
      description: 'Full balayage, highlights, or all-over glossy hair tone with bond protector.',
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Manicure',
      category: 'Nails',
      price: 30,
      duration: 40,
      description: 'Classic gel manicure with nail contouring, cuticle therapy, and hand massage.',
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Pedicure',
      category: 'Nails',
      price: 45,
      duration: 50,
      description: 'Aromatherapy sea-salt foot soak, callus treatment, exfoliation, and polish.',
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Bridal Makeup',
      category: 'Makeup',
      price: 180,
      duration: 120,
      description: 'Signature HD long-wearing bridal makeover with strip lashes and airbrush touch.',
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Threading',
      category: 'Brows & Face',
      price: 15,
      duration: 15,
      description: 'Expert eyebrow sculpting and gentle facial threading contour.',
      isActive: true,
      isDemoData: true,
    },
  ];

  const createdServices = await Service.insertMany(demoServicesData);
  const serviceMap = new Map<string, mongoose.Types.ObjectId>();
  createdServices.forEach((s) => serviceMap.set(s.name, s._id as mongoose.Types.ObjectId));

  // 3. Define 5 Demo Staff Members
  const standardWeekSchedule = {
    monday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    tuesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    wednesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    thursday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    friday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    saturday: { isWorking: true, startTime: '09:00', endTime: '17:00' },
    sunday: { isWorking: false, startTime: '10:00', endTime: '16:00' },
  };

  const demoStaffData = [
    {
      businessId,
      name: 'Elena Rostova',
      role: 'Senior Hair Stylist',
      phone: '+1 (555) 234-5601',
      email: 'elena.rostova@bizmate-demo.internal',
      specialization: 'Haircut & Hair Coloring',
      workingHours: standardWeekSchedule,
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Maya Patel',
      role: 'Master Esthetician',
      phone: '+1 (555) 234-5602',
      email: 'maya.patel@bizmate-demo.internal',
      specialization: 'Facial & Skin Care',
      workingHours: standardWeekSchedule,
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'David Miller',
      role: 'Creative Stylist & Barber',
      phone: '+1 (555) 234-5603',
      email: 'david.miller@bizmate-demo.internal',
      specialization: 'Haircut & Hair Spa',
      workingHours: standardWeekSchedule,
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Sophie Dubois',
      role: 'Nail Technician',
      phone: '+1 (555) 234-5604',
      email: 'sophie.dubois@bizmate-demo.internal',
      specialization: 'Manicure & Pedicure',
      workingHours: standardWeekSchedule,
      isActive: true,
      isDemoData: true,
    },
    {
      businessId,
      name: 'Priya Sharma',
      role: 'Bridal Makeup Artist',
      phone: '+1 (555) 234-5605',
      email: 'priya.sharma@bizmate-demo.internal',
      specialization: 'Bridal Makeup & Threading',
      workingHours: standardWeekSchedule,
      isActive: true,
      isDemoData: true,
    },
  ];

  const createdStaff = await Staff.insertMany(demoStaffData);

  // Map staff by capability
  const staffByRole = {
    hairCutColor: [createdStaff[0], createdStaff[2]], // Elena, David
    skinCare: [createdStaff[1]],                     // Maya
    hairSpa: [createdStaff[0], createdStaff[2]],     // Elena, David
    nails: [createdStaff[3]],                        // Sophie
    makeupThreading: [createdStaff[4]],              // Priya
  };

  // 4. Define 50 Demo Customers with diverse realistic profiles
  const rawCustomerNames = [
    'Emma Watson', 'Liam Johnson', 'Olivia Smith', 'Noah Williams', 'Ava Brown',
    'Ethan Jones', 'Sophia Garcia', 'Mason Miller', 'Isabella Davis', 'Lucas Rodriguez',
    'Mia Martinez', 'Oliver Hernandez', 'Harper Lopez', 'Aiden Gonzalez', 'Evelyn Wilson',
    'James Anderson', 'Amelia Thomas', 'Benjamin Taylor', 'Charlotte Moore', 'Alexander Jackson',
    'Abigail Martin', 'Henry Lee', 'Emily Perez', 'Sebastian Thompson', 'Elizabeth White',
    'Daniel Harris', 'Sofia Sanchez', 'Matthew Clark', 'Avery Ramirez', 'Jackson Lewis',
    'Ella Robinson', 'Samuel Walker', 'Scarlett Young', 'David Allen', 'Grace King',
    'Joseph Wright', 'Chloe Scott', 'Carter Torres', 'Victoria Nguyen', 'Owen Hill',
    'Riley Flores', 'Wyatt Green', 'Aria Adams', 'John Nelson', 'Lily Baker',
    'Luke Hall', 'Aubrey Rivera', 'Gabriel Campbell', 'Zoey Mitchell', 'Anthony Roberts'
  ];

  const now = new Date();

  // Create customer documents
  const customerDocs = rawCustomerNames.map((name, index) => {
    const slug = name.toLowerCase().replace(/\s+/g, '.');
    const phoneNum = String(1000 + index).padStart(4, '0');
    const phone = `+1 (555) 012-${phoneNum}`;
    const email = `${slug}@demo-client.internal`;

    // Vary customer birthdays across the year
    const birthYear = 1985 + (index % 18);
    const birthMonth = index % 12;
    const birthDay = 1 + (index % 27);
    const dateOfBirth = new Date(birthYear, birthMonth, birthDay);

    return {
      businessId,
      name,
      phone,
      email,
      dateOfBirth,
      notes: index % 4 === 0 ? 'Prefers gentle scalp pressure and organic products' : undefined,
      totalVisits: 0,
      totalSpending: 0,
      isDemoData: true,
      createdAt: new Date(now.getTime() - (120 - (index % 40)) * 24 * 60 * 60 * 1000),
      updatedAt: now,
    };
  });

  const createdCustomers = await Customer.insertMany(customerDocs);

  // 5. Build 120-130 Realistic Appointments across the past 90 days up to upcoming 7 days
  // Ensure:
  // - No overlapping slots for same staff member
  // - Realistic status distribution (Completed, Cancelled, No-show, Confirmed, Pending)
  // - Respecting working hours: 09:00 - 17:00
  // - Diverse customers (repeat, new, inactive 30/60/90)

  // Track staff busy intervals per day: key = `staffId_YYYY-MM-DD` => array of [startMin, endMin]
  const staffBookings = new Map<string, Array<{ start: number; end: number }>>();

  const timeToMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  const minutesToTime = (min: number) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const isStaffFree = (staffId: string, dateStr: string, startMin: number, endMin: number): boolean => {
    const key = `${staffId}_${dateStr}`;
    const existing = staffBookings.get(key) || [];
    for (const b of existing) {
      if (startMin < b.end && endMin > b.start) {
        return false;
      }
    }
    return true;
  };

  const markStaffBooked = (staffId: string, dateStr: string, startMin: number, endMin: number) => {
    const key = `${staffId}_${dateStr}`;
    const existing = staffBookings.get(key) || [];
    existing.push({ start: startMin, end: endMin });
    staffBookings.set(key, existing);
  };

  // Map service names to preferred staff
  const getStaffForService = (serviceName: string) => {
    switch (serviceName) {
      case 'Haircut':
      case 'Hair Coloring':
        return staffByRole.hairCutColor;
      case 'Hair Spa':
        return staffByRole.hairSpa;
      case 'Facial':
        return staffByRole.skinCare;
      case 'Manicure':
      case 'Pedicure':
        return staffByRole.nails;
      case 'Bridal Makeup':
      case 'Threading':
        return staffByRole.makeupThreading;
      default:
        return createdStaff;
    }
  };

  // Appointment blueprint definitions
  const appointmentDocs: Array<any> = [];

  // Group customers into segments:
  // Cohort A: 25 Active repeat clients (visits in past 30 days, plus previous visits 30-90 days ago)
  // Cohort B: 12 New clients (1 visit in past 30 days)
  // Cohort C: 6 Inactive 30+ to 60 days (last visit 35-55 days ago)
  // Cohort D: 4 Inactive 60+ to 90 days (last visit 65-85 days ago)
  // Cohort E: 3 Inactive 90+ days (last visit 95-110 days ago)

  const activeCustomers = createdCustomers.slice(0, 25);
  const newCustomers = createdCustomers.slice(25, 37);
  const inactive30Customers = createdCustomers.slice(37, 43);
  const inactive60Customers = createdCustomers.slice(43, 47);
  const inactive90Customers = createdCustomers.slice(47, 50);

  const possibleStartHours = [9, 10, 11, 13, 14, 15, 16]; // working hours 09:00 - 17:00

  // Helper to schedule an appointment safely without overlap
  const scheduleAppointment = (
    cust: any,
    targetDate: Date,
    preferredService: any,
    forcedStatus?: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'No-show'
  ): boolean => {
    const dateStr = targetDate.toISOString().split('T')[0];
    const availableStaffList = getStaffForService(preferredService.name);
    const duration = preferredService.duration || 60;

    // Try finding an available staff and time slot
    for (const staff of availableStaffList) {
      const staffIdStr = staff._id.toString();
      for (const hour of possibleStartHours) {
        for (const minute of [0, 30]) {
          const startMin = hour * 60 + minute;
          const endMin = startMin + duration;

          // salon closes at 18:00 (1080 min)
          if (endMin > 18 * 60) continue;

          if (isStaffFree(staffIdStr, dateStr, startMin, endMin)) {
            markStaffBooked(staffIdStr, dateStr, startMin, endMin);

            let status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'No-show';
            if (forcedStatus) {
              status = forcedStatus;
            } else if (targetDate > now) {
              status = Math.random() < 0.65 ? 'Confirmed' : 'Pending';
            } else {
              const rand = Math.random();
              if (rand < 0.85) status = 'Completed';
              else if (rand < 0.94) status = 'Cancelled';
              else status = 'No-show';
            }

            appointmentDocs.push({
              businessId,
              customerId: cust._id,
              serviceId: preferredService._id,
              staffId: staff._id,
              date: new Date(targetDate),
              startTime: minutesToTime(startMin),
              duration,
              price: preferredService.price,
              status,
              notes: status === 'Cancelled' ? 'Customer rescheduled via phone' : undefined,
              isDemoData: true,
              createdAt: new Date(targetDate.getTime() - 2 * 24 * 60 * 60 * 1000),
              updatedAt: targetDate,
            });
            return true;
          }
        }
      }
    }
    return false;
  };

  // Helper to get service by index or cycle
  const getService = (idx: number) => createdServices[idx % createdServices.length];

  // 1. Generate Historical Appointments for Cohort A (Active Repeat Customers: 2 to 4 appointments each)
  activeCustomers.forEach((cust, i) => {
    // Recent visit (1 to 25 days ago) - completed
    const daysAgo1 = 3 + (i % 22);
    const date1 = new Date(now.getTime() - daysAgo1 * 24 * 60 * 60 * 1000);
    date1.setHours(10, 0, 0, 0);
    scheduleAppointment(cust, date1, getService(i), 'Completed');

    // Older visit (35 to 55 days ago) - completed
    const daysAgo2 = 35 + ((i * 3) % 20);
    const date2 = new Date(now.getTime() - daysAgo2 * 24 * 60 * 60 * 1000);
    date2.setHours(11, 0, 0, 0);
    scheduleAppointment(cust, date2, getService(i + 1), 'Completed');

    // Even older visit (60 to 85 days ago)
    if (i % 2 === 0) {
      const daysAgo3 = 60 + ((i * 2) % 25);
      const date3 = new Date(now.getTime() - daysAgo3 * 24 * 60 * 60 * 1000);
      date3.setHours(14, 0, 0, 0);
      scheduleAppointment(cust, date3, getService(i + 2), i % 6 === 0 ? 'Cancelled' : 'Completed');
    }

    // Upcoming appointment for active customers (1 to 7 days ahead)
    if (i % 3 === 0) {
      const daysAhead = 1 + (i % 7);
      const futureDate = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
      futureDate.setHours(13, 0, 0, 0);
      scheduleAppointment(cust, futureDate, getService(i + 3), 'Confirmed');
    } else if (i % 5 === 0) {
      const daysAhead = 2 + (i % 5);
      const futureDate = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
      futureDate.setHours(15, 0, 0, 0);
      scheduleAppointment(cust, futureDate, getService(i + 4), 'Pending');
    }
  });

  // 2. Generate Appointments for Cohort B (New Customers: 1 visit 5-25 days ago)
  newCustomers.forEach((cust, i) => {
    const daysAgo = 5 + (i * 2);
    const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    date.setHours(11, 30, 0, 0);
    const status = i === 11 ? 'Cancelled' : 'Completed';
    scheduleAppointment(cust, date, getService(i + 2), status);
  });

  // 3. Generate Appointments for Cohort C (Inactive 30+ to 60 days: last visit 35 to 55 days ago)
  inactive30Customers.forEach((cust, i) => {
    const daysAgo = 36 + (i * 3);
    const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    date.setHours(14, 0, 0, 0);
    scheduleAppointment(cust, date, getService(i), 'Completed');
  });

  // 4. Generate Appointments for Cohort D (Inactive 60+ to 90 days: last visit 65 to 85 days ago)
  inactive60Customers.forEach((cust, i) => {
    const daysAgo = 66 + (i * 4);
    const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    date.setHours(15, 0, 0, 0);
    scheduleAppointment(cust, date, getService(i + 1), 'Completed');
  });

  // 5. Generate Appointments for Cohort E (Inactive 90+ days: last visit 95 to 110 days ago)
  inactive90Customers.forEach((cust, i) => {
    const daysAgo = 95 + (i * 5);
    const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    date.setHours(10, 30, 0, 0);
    scheduleAppointment(cust, date, getService(i + 3), 'Completed');
  });

  // 6. Additional Upcoming Appointments (today & next 7 days) to reach ~120-130 total and provide active calendar
  for (let d = 0; d <= 7; d++) {
    const date = new Date(now.getTime() + d * 24 * 60 * 60 * 1000);
    date.setHours(9, 0, 0, 0);

    // Pick 2-3 customers for each upcoming day
    const c1 = activeCustomers[(d * 3) % activeCustomers.length];
    const c2 = newCustomers[(d * 2) % newCustomers.length];
    scheduleAppointment(c1, date, getService(d), d % 2 === 0 ? 'Confirmed' : 'Pending');
    scheduleAppointment(c2, date, getService(d + 2), d % 3 === 0 ? 'Pending' : 'Confirmed');
  }

  // Insert all generated appointments
  const createdAppointments = await Appointment.insertMany(appointmentDocs);

  // 7. Update Customer Aggregates (totalVisits, totalSpending, lastVisit, lastVisitDate, nextAppointment)
  // to ensure 100% database consistency across MongoDB queries and analytics
  const customerUpdates = new Map<string, {
    totalVisits: number;
    totalSpending: number;
    lastVisit?: Date;
    nextAppointment?: Date;
  }>();

  for (const appt of createdAppointments) {
    const cId = appt.customerId.toString();
    let record = customerUpdates.get(cId);
    if (!record) {
      record = { totalVisits: 0, totalSpending: 0 };
      customerUpdates.set(cId, record);
    }

    const apptDate = new Date(appt.date);

    if (appt.status === 'Completed') {
      record.totalVisits += 1;
      record.totalSpending += appt.price || 0;
      if (!record.lastVisit || apptDate > record.lastVisit) {
        record.lastVisit = apptDate;
      }
    }

    if (apptDate >= now && (appt.status === 'Confirmed' || appt.status === 'Pending')) {
      if (!record.nextAppointment || apptDate < record.nextAppointment) {
        record.nextAppointment = apptDate;
      }
    }
  }

  const bulkOps = [];
  for (const [cId, stats] of customerUpdates.entries()) {
    bulkOps.push({
      updateOne: {
        filter: { _id: new mongoose.Types.ObjectId(cId) },
        update: {
          $set: {
            totalVisits: stats.totalVisits,
            totalSpending: stats.totalSpending,
            lastVisit: stats.lastVisit,
            lastVisitDate: stats.lastVisit,
            nextAppointment: stats.nextAppointment,
          },
        },
      },
    });
  }

  if (bulkOps.length > 0) {
    await Customer.bulkWrite(bulkOps);
  }

  // 8. Create 2 Sample Demo Campaigns for the current business
  const demoCampaigns = [
    {
      businessId,
      name: 'Autumn Glow Hair Care Special',
      type: 'reengagement',
      audienceType: 'inactive60',
      audienceFilter: 'Clients inactive for 60+ days',
      audienceCount: 4,
      offerType: 'percentage',
      offerValue: '20% OFF',
      goal: 'Re-engage past clients with seasonal hair rejuvenation discount',
      tone: 'Friendly & Welcoming',
      title: 'We miss pampering you at BizMate Salon!',
      message: 'Hello {Customer Name}! It has been a while since your last pampering session. Enjoy an exclusive 20% OFF on any Hair Spa or Coloring this week. Book your spot today!',
      callToAction: 'Book with 20% OFF',
      status: 'active',
      isDemoData: true,
      createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      updatedAt: now,
    },
    {
      businessId,
      name: 'Weekend VIP Manicure & Pedicure Duo',
      type: 'service_promo',
      audienceType: 'all',
      audienceFilter: 'All registered salon clients',
      audienceCount: 50,
      offerType: 'fixed',
      offerValue: '$15 OFF combo',
      goal: 'Promote nail care combos for weekend appointments',
      tone: 'Excited & Luxurious',
      title: 'Step into weekend luxury with our Mani-Pedi combo',
      message: 'Treat yourself to our Deluxe Mani-Pedi combo this weekend! Save $15 and enjoy relaxing nail therapy by our certified technicians.',
      callToAction: 'Reserve Your Nail Slot',
      status: 'draft',
      isDemoData: true,
      createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      updatedAt: now,
    },
  ];

  const createdCampaigns = await Campaign.insertMany(demoCampaigns);

  return {
    servicesCreated: createdServices.length,
    staffCreated: createdStaff.length,
    customersCreated: createdCustomers.length,
    appointmentsCreated: createdAppointments.length,
    campaignsCreated: createdCampaigns.length,
  };
};

/**
 * Clears ONLY demo data (isDemoData === true) belonging strictly to the specified businessId.
 * Never touches real user data.
 */
export const clearDemoData = async (businessIdStr: string): Promise<ClearResult> => {
  const businessId = new mongoose.Types.ObjectId(businessIdStr);

  // Safe deletion in dependency order:
  // 1. Appointments
  const apptResult = await Appointment.deleteMany({ businessId, isDemoData: true });

  // 2. Campaigns
  const campResult = await Campaign.deleteMany({ businessId, isDemoData: true });

  // 3. Customers
  const custResult = await Customer.deleteMany({ businessId, isDemoData: true });

  // 4. Staff
  const staffResult = await Staff.deleteMany({ businessId, isDemoData: true });

  // 5. Services
  const servResult = await Service.deleteMany({ businessId, isDemoData: true });

  return {
    appointmentsDeleted: apptResult.deletedCount || 0,
    campaignsDeleted: campResult.deletedCount || 0,
    customersDeleted: custResult.deletedCount || 0,
    staffDeleted: staffResult.deletedCount || 0,
    servicesDeleted: servResult.deletedCount || 0,
  };
};
