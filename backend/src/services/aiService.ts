import Business from '../models/Business';
import Service from '../models/Service';
import Staff from '../models/Staff';
import Customer from '../models/Customer';
import Appointment from '../models/Appointment';

export interface BusinessContextData {
  businessName: string;
  businessType: string;
  services: Array<{ name: string; price: number; duration: number; category?: string }>;
  staff: Array<{ name: string; role: string; specialization?: string }>;
  activeAppointmentsCount: number;
  totalCustomers: number;
  mostBookedService?: string;
  quietestDays?: string[];
  inactiveCustomersCount: number;
}

// Fetch and aggregate actual business context for AI prompts
export const getBusinessContext = async (businessId: any): Promise<BusinessContextData> => {
  const [business, services, staff, customers, appointments] = await Promise.all([
    Business.findById(businessId),
    Service.find({ businessId, isActive: true }),
    Staff.find({ businessId, isActive: true }),
    Customer.find({ businessId }),
    Appointment.find({ businessId })
      .populate('serviceId', 'name')
      .populate('customerId', 'name')
      .populate('staffId', 'name')
  ]);

  const businessName = business?.name || 'Salon';
  const businessType = business?.type || 'Salon';

  // Compute most booked service
  const serviceCounts: Record<string, number> = {};
  appointments.forEach(a => {
    const sName = (a.serviceId as any)?.name;
    if (sName) {
      serviceCounts[sName] = (serviceCounts[sName] || 0) + 1;
    }
  });

  let mostBookedService = 'N/A';
  let maxCount = 0;
  Object.entries(serviceCounts).forEach(([name, count]) => {
    if (count > maxCount) {
      maxCount = count;
      mostBookedService = name;
    }
  });

  // Calculate inactive customers (no visit in last 30+ days)
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const inactiveCustomersCount = customers.filter(c => {
    if (!c.lastVisit) return true;
    return new Date(c.lastVisit) < thirtyDaysAgo;
  }).length;

  return {
    businessName,
    businessType,
    services: services.map(s => ({
      name: s.name,
      price: s.price,
      duration: s.duration,
      category: s.category
    })),
    staff: staff.map(st => ({
      name: st.name,
      role: st.role,
      specialization: st.specialization
    })),
    activeAppointmentsCount: appointments.filter(a => a.status !== 'Cancelled').length,
    totalCustomers: customers.length,
    mostBookedService: mostBookedService !== 'N/A' ? mostBookedService : (services[0]?.name || 'Haircut'),
    inactiveCustomersCount
  };
};

// Check if external AI key is present
const getApiKey = () => process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.AI_API_KEY;

// Real AI Provider via Google Gemini API if key is available
const callRealAI = async (systemPrompt: string, userPrompt: string): Promise<string> => {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
  if (geminiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemPrompt}\n\nTask:\n${userPrompt}` }]
              }
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 600
            }
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text.trim();
      }
    } catch (err) {
      console.warn('Real AI API call failed, falling back to contextual engine:', err);
    }
  }
  return '';
};

// Smart Contextual Engine (Mock Provider when no API key configured)
export const aiService = {
  // 1. Natural Language Chat
  generateChatResponse: async (businessId: any, prompt: string, history: Array<{ role: string; content: string }> = []): Promise<{ text: string; isMock: boolean }> => {
    const context = await getBusinessContext(businessId);
    const systemPrompt = `You are BizMate AI, the intelligent assistant for ${context.businessName} (a ${context.businessType}). You have direct knowledge of the salon's offerings: Services: ${context.services.map(s => `${s.name} (₹${s.price})`).join(', ')}. Staff: ${context.staff.map(s => `${s.name} (${s.role})`).join(', ')}. Most booked service: ${context.mostBookedService}. Total customers: ${context.totalCustomers}. Inactive customers (30+ days): ${context.inactiveCustomersCount}. Answer helpfully and concisely.`;

    // Try real AI provider if configured
    if (getApiKey()) {
      const realResponse = await callRealAI(systemPrompt, prompt);
      if (realResponse) {
        return { text: realResponse, isMock: false };
      }
    }

    // Contextual Mock Intelligence
    const lower = prompt.toLowerCase();
    let reply = '';

    if (lower.includes('busiest') || lower.includes('busy') || lower.includes('peak')) {
      reply = `Based on your appointments, weekends (Saturday & Sunday) and Friday evenings are your busiest periods. Your top requested service during peak hours is **${context.mostBookedService}**.`;
    } else if (lower.includes('service') && (lower.includes('most') || lower.includes('popular') || lower.includes('often'))) {
      reply = `**${context.mostBookedService}** is currently your most frequently booked service! We recommend promoting add-ons (like head massages or deep conditioning) alongside it to increase ticket size.`;
    } else if (lower.includes('inactive') || lower.includes('haven\'t visited') || lower.includes('retention') || lower.includes('lost')) {
      reply = `You currently have **${context.inactiveCustomersCount} customer(s)** who haven't visited in over 30 days. You can use our **Customer Re-engagement Tool** to send them a personalized WhatsApp message with a 10% return discount!`;
    } else if (lower.includes('promote') || lower.includes('weekend') || lower.includes('campaign') || lower.includes('marketing')) {
      const featuredSrv = context.services[0]?.name || 'Hair Spa';
      reply = `Here is a high-converting weekend promo idea for ${context.businessName}:\n\n✨ *"Pamper Yourself This Weekend! Book any ${featuredSrv} and receive a complimentary scalp massage. Limited slots available — book your spot today!"*`;
    } else if (lower.includes('repeat') || lower.includes('increase') || lower.includes('grow')) {
      reply = `Here are 3 proven strategies to boost repeat visits for ${context.businessName}:\n1. **Re-engage past clients**: Send a 45-day check-in WhatsApp message offering a priority slot.\n2. **Package bundles**: Combine ${context.services.slice(0, 2).map(s => s.name).join(' + ')} with a 15% discount for bookings made within 3 weeks.\n3. **Loyalty incentives**: Offer the 5th haircut/facial at 50% off.`;
    } else if (lower.includes('price') || lower.includes('cost') || lower.includes('menu')) {
      reply = `Here is your current active service catalog:\n${context.services.map(s => `• **${s.name}**: ₹${s.price} (${s.duration} mins)`).join('\n')}`;
    } else {
      reply = `Hello! I'm your **BizMate AI** assistant for **${context.businessName}**. I monitor your ${context.services.length} active services, ${context.staff.length} staff members, and client booking patterns. You can ask me about scheduling trends, marketing campaign ideas, customer re-engagement suggestions, or generating client replies.`;
    }

    return { text: reply, isMock: true };
  },

  // 2. Customer Query Reply Generator
  generateCustomerReply: async (businessId: any, message: string, tone: 'Friendly' | 'Professional' | 'Short' | 'Warm' = 'Friendly', extraContext?: string): Promise<{ text: string; isMock: boolean }> => {
    const context = await getBusinessContext(businessId);
    const systemPrompt = `You are the customer service representative for ${context.businessName}. Services available: ${context.services.map(s => `${s.name}: ₹${s.price} (${s.duration}m)`).join(', ')}. Generate a response to the customer's message with a ${tone} tone.`;
    const userPrompt = `Customer message: "${message}"\nAdditional Context: ${extraContext || 'None'}`;

    if (getApiKey()) {
      const real = await callRealAI(systemPrompt, userPrompt);
      if (real) return { text: real, isMock: false };
    }

    // Contextual matching
    const lowerMsg = message.toLowerCase();
    const matchedService = context.services.find(s => lowerMsg.includes(s.name.toLowerCase()));

    let reply = '';
    if (matchedService) {
      if (tone === 'Short') {
        reply = `Hi! Our ${matchedService.name} is ₹${matchedService.price} (${matchedService.duration} mins). Would you like to book a slot for today?`;
      } else if (tone === 'Warm' || tone === 'Friendly') {
        reply = `Hello! Thanks for reaching out to ${context.businessName} ✨ Our ${matchedService.name} is priced at ₹${matchedService.price} and takes about ${matchedService.duration} minutes of relaxing care. We'd love to have you over! When would you like to visit?`;
      } else {
        reply = `Dear client, thank you for contacting ${context.businessName}. The ${matchedService.name} service is ₹${matchedService.price} with a duration of ${matchedService.duration} minutes. Please let us know your preferred date and time to reserve your appointment.`;
      }
    } else {
      if (tone === 'Short') {
        reply = `Hi! Thank you for reaching out to ${context.businessName}. How can we assist you with our salon services today?`;
      } else if (tone === 'Warm' || tone === 'Friendly') {
        reply = `Hello! ✨ Thanks for contacting ${context.businessName}. We would love to pamper you! How can we help you with your styling or wellness needs today?`;
      } else {
        reply = `Thank you for contacting ${context.businessName}. We offer a complete range of hair, skin, and wellness treatments. Please let us know how we may assist you with your booking.`;
      }
    }

    return { text: reply, isMock: true };
  },

  // 3. Appointment Reminder Generator
  generateAppointmentReminder: async (businessId: any, appt: { customerName: string; serviceName: string; date: string; time: string; staffName?: string }): Promise<{ text: string; isMock: boolean }> => {
    const context = await getBusinessContext(businessId);
    const systemPrompt = `Generate a polite, friendly WhatsApp appointment reminder for ${context.businessName}.`;
    const userPrompt = `Customer: ${appt.customerName}, Service: ${appt.serviceName}, Date: ${appt.date}, Time: ${appt.time}, Staff: ${appt.staffName || 'Our specialist'}`;

    if (getApiKey()) {
      const real = await callRealAI(systemPrompt, userPrompt);
      if (real) return { text: real, isMock: false };
    }

    const staffText = appt.staffName ? ` with ${appt.staffName}` : '';
    const reminder = `Hi ${appt.customerName}! 🌸 Just a friendly reminder that your appointment for ${appt.serviceName}${staffText} at ${context.businessName} is scheduled for ${appt.date} at ${appt.time}.\n\nIf you need to reschedule, please let us know. We look forward to seeing you! ✨`;

    return { text: reminder, isMock: true };
  },

  // 4. Review Response Generator
  generateReviewResponse: async (businessId: any, reviewText: string, rating: number): Promise<{ text: string; isMock: boolean }> => {
    const context = await getBusinessContext(businessId);
    const systemPrompt = `You are the owner of ${context.businessName}. Generate a thoughtful review response for a ${rating}-star review. If rating >= 4, express warm gratitude. If rating <= 3, apologize politely, acknowledge the feedback, and provide a direct contact to make it right. Never be defensive.`;
    const userPrompt = `Review: "${reviewText}" (${rating} Stars)`;

    if (getApiKey()) {
      const real = await callRealAI(systemPrompt, userPrompt);
      if (real) return { text: real, isMock: false };
    }

    let response = '';
    if (rating >= 4) {
      response = `Thank you so much for the wonderful review! ✨ We're thrilled you had a fantastic experience at ${context.businessName}. Our team loves making you look and feel your best, and we can't wait to welcome you back again soon!`;
    } else if (rating === 3) {
      response = `Thank you for sharing your feedback with us. At ${context.businessName}, we strive to provide 5-star experiences to every guest. We would appreciate the opportunity to learn how we can improve. Please feel free to reach out to us directly so we can ensure your next visit is exceptional.`;
    } else {
      response = `Thank you for taking the time to leave your feedback. We are truly sorry to hear that your recent visit did not meet your expectations. Quality and customer happiness are our highest priorities at ${context.businessName}. Please contact our management team directly so we can resolve this and make things right for you.`;
    }

    return { text: response, isMock: true };
  },

  // 5. Customer Re-engagement Generator
  generateReengagementMessage: async (businessId: any, customer: { name: string; daysSinceLastVisit: number; favoriteService?: string }): Promise<{ text: string; isMock: boolean }> => {
    const context = await getBusinessContext(businessId);
    const serviceMention = customer.favoriteService ? `another ${customer.favoriteService}` : 'your next salon session';

    const systemPrompt = `Generate a warm, non-pushy customer retention WhatsApp message for a client who hasn't visited in ${customer.daysSinceLastVisit} days. Business: ${context.businessName}.`;
    const userPrompt = `Customer: ${customer.name}, Inactive days: ${customer.daysSinceLastVisit}, Preferred service: ${customer.favoriteService || 'General'}`;

    if (getApiKey()) {
      const real = await callRealAI(systemPrompt, userPrompt);
      if (real) return { text: real, isMock: false };
    }

    const message = `Hi ${customer.name}! 🌟 It's been a little while since your last visit to ${context.businessName}, and we hope you're doing wonderfully!\n\nWe'd love to welcome you back for ${serviceMention}. As a special thank you for being our valued client, enjoy 10% off your booking this week.\n\nReply to this message to reserve your preferred slot! 💇‍♀️✨`;

    return { text: message, isMock: true };
  },

  // 6. Promotional Campaign Copy Generator
  generateCampaignMessage: async (businessId: any, campaignType: string, targetService?: string, discountPercent?: number, notes?: string): Promise<{ text: string; isMock: boolean }> => {
    const context = await getBusinessContext(businessId);
    const serviceName = targetService || context.mostBookedService || 'Special Treatment';
    const discountText = discountPercent ? `${discountPercent}% OFF` : 'Exclusive Special Offer';

    const systemPrompt = `Create an engaging promotional WhatsApp marketing text for ${context.businessName}. Campaign Type: ${campaignType}.`;
    const userPrompt = `Offer: ${discountText} on ${serviceName}. Notes: ${notes || 'None'}`;

    if (getApiKey()) {
      const real = await callRealAI(systemPrompt, userPrompt);
      if (real) return { text: real, isMock: false };
    }

    let campaign = '';
    switch (campaignType) {
      case 'weekend':
        campaign = `🎉 *WEEKEND GLAMOUR OFFER at ${context.businessName}!*\n\nTreat yourself this weekend to our premium *${serviceName}* with *${discountText}*!\n\n📅 Valid Friday through Sunday only.\n⚡ Limited slots available!\n\n👉 Reply *BOOK* or call us to lock in your appointment today! ✨`;
        break;
      case 'new_customer':
        campaign = `✨ *Welcome to ${context.businessName}!* ✨\n\nExperience luxury beauty and styling with *${discountText}* on your first *${serviceName}* booking.\n\nRelax with our certified stylists. Reply to this message to claim your welcome voucher today! 💆‍♀️`;
        break;
      case 'festival':
        campaign = `🪔 *Festive Glow with ${context.businessName}!* 🌸\n\nGet festival-ready! Book your *${serviceName}* package and enjoy *${discountText}* plus a complimentary styling session.\n\nSlots fill up quickly — book yours today! 🌟`;
        break;
      case 'birthday':
        campaign = `🎂 *Happy Birthday from ${context.businessName}!* 🎁\n\nCelebrate your special month with *${discountText}* on your favorite *${serviceName}*! Valid throughout your birthday month.\n\nTreat yourself — you deserve it! 💖`;
        break;
      default:
        campaign = `💫 *Special Offer from ${context.businessName}!* 💫\n\nEnjoy *${discountText}* on *${serviceName}* this week only! Book your session with our top stylists and step out glowing.\n\nReply now to reserve your slot! 💇‍♀️✨`;
    }

    return { text: campaign, isMock: true };
  }
};
