import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Bot, 
  Sparkles, 
  Send, 
  MessageSquare, 
  Calendar, 
  Star, 
  Users, 
  Megaphone, 
  Lightbulb, 
  Copy, 
  Check, 
  RefreshCw, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  Info
} from 'lucide-react';
import { 
  aiApi, 
  type AIChatMessage, 
  type RetentionCustomer, 
  type BusinessInsightsData 
} from '../api/ai';
import { appointmentApi, type Appointment } from '../api/appointments';
import { serviceApi, type Service } from '../api/services';

const SUGGESTED_PROMPTS = [
  "What are my busiest days?",
  "Which service is booked most often?",
  "Which customers haven't visited recently?",
  "What should I promote this weekend?",
  "Give me ideas to increase repeat customers."
];

export const AI: React.FC = () => {
  const navigate = useNavigate();
  // Chat state
  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello! I'm your **BizMate AI Assistant**. I analyze your salon's services, staff schedule, and booking trends in real time.\n\nAsk me anything about your salon performance, marketing ideas, or select one of the quick actions above!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Retention & Insights State
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [retentionCustomers, setRetentionCustomers] = useState<RetentionCustomer[]>([]);
  const [retentionCounts, setRetentionCounts] = useState({ count30: 0, count60: 0, count90: 0 });
  const [loadingRetention, setLoadingRetention] = useState(true);
  const [insightsData, setInsightsData] = useState<BusinessInsightsData | null>(null);

  // Live Data for Modals
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);

  // Notification Toast
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Active Action Modal
  type ModalType = 'none' | 'reply' | 'reminder' | 'review' | 'reengage' | 'campaign';
  const [activeModal, setActiveModal] = useState<ModalType>('none');

  // Modal 1: Customer Reply Generator State
  const [replyCustomerMsg, setReplyCustomerMsg] = useState('How much is your hair spa and how long does it take?');
  const [replyTone, setReplyTone] = useState<'Friendly' | 'Professional' | 'Short' | 'Warm'>('Friendly');
  const [replyExtraContext, setReplyExtraContext] = useState('');
  const [generatedReply, setGeneratedReply] = useState('');
  const [loadingReply, setLoadingReply] = useState(false);

  // Modal 2: Appointment Reminder State
  const [selectedApptId, setSelectedApptId] = useState('');
  const [generatedReminder, setGeneratedReminder] = useState('');
  const [loadingReminder, setLoadingReminder] = useState(false);

  // Modal 3: Review Response State
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState('Absolutely loved my haircut and styling session with Priya! The salon is spotless.');
  const [generatedReviewResponse, setGeneratedReviewResponse] = useState('');
  const [loadingReview, setLoadingReview] = useState(false);

  // Modal 4: Re-engagement Message State
  const [targetCustomer, setTargetCustomer] = useState<{ name: string; daysSinceLastVisit: number; favoriteService?: string } | null>(null);
  const [generatedReengageMsg, setGeneratedReengageMsg] = useState('');
  const [loadingReengage, setLoadingReengage] = useState(false);

  // Modal 5: Campaign Copy State
  const [campaignType, setCampaignType] = useState('weekend');
  const [campaignService, setCampaignService] = useState('');
  const [campaignDiscount, setCampaignDiscount] = useState<number>(15);
  const [campaignNotes, setCampaignNotes] = useState('');
  const [generatedCampaign, setGeneratedCampaign] = useState('');
  const [loadingCampaign, setLoadingCampaign] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleCopyText = (text: string, id: string = 'generic') => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Copied to clipboard!', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Fetch retention & insights data
  const loadInsightsAndRetention = async (days: number = 30) => {
    try {
      setLoadingRetention(true);
      const [retData, insData, appts, srvs] = await Promise.all([
        aiApi.getRetentionCustomers(days),
        aiApi.getBusinessInsights(),
        appointmentApi.getAppointments(),
        serviceApi.getServices({ activeOnly: true })
      ]);
      setRetentionCustomers(retData.customers);
      setRetentionCounts({
        count30: retData.count30,
        count60: retData.count60,
        count90: retData.count90
      });
      setInsightsData(insData);
      setAppointments(appts);
      setServices(srvs);
      if (srvs.length > 0 && !campaignService) {
        setCampaignService(srvs[0].name);
      }
      if (appts.length > 0 && !selectedApptId) {
        setSelectedApptId(appts[0]._id);
      }
    } catch (err: any) {
      console.error('Error loading AI insights:', err);
    } finally {
      setLoadingRetention(false);
    }
  };

  useEffect(() => {
    loadInsightsAndRetention(retentionDays);
  }, [retentionDays]);

  // Scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  // Handle Send Chat
  const handleSendChat = async (promptToSend?: string) => {
    const text = promptToSend || inputPrompt;
    if (!text.trim() || chatLoading) return;

    const userMsg: AIChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!promptToSend) setInputPrompt('');
    setChatLoading(true);

    try {
      const history = messages.slice(-4).map(m => ({ role: m.role, content: m.content }));
      const res = await aiApi.chat(text.trim(), history);

      const aiMsg: AIChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isMock: res.isMock
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      showToast(err.message || 'Failed to get response from AI', 'error');
    } finally {
      setChatLoading(false);
    }
  };

  // Generator 1: Customer Reply
  const handleGenerateReply = async () => {
    if (!replyCustomerMsg.trim()) return;
    try {
      setLoadingReply(true);
      const res = await aiApi.generateReply({
        message: replyCustomerMsg.trim(),
        tone: replyTone,
        context: replyExtraContext.trim()
      });
      setGeneratedReply(res.text);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate reply', 'error');
    } finally {
      setLoadingReply(false);
    }
  };

  // Generator 2: Appointment Reminder
  const handleGenerateReminder = async () => {
    const appt = appointments.find(a => a._id === selectedApptId);
    if (!appt) {
      showToast('Please select an appointment first', 'error');
      return;
    }
    const cName = typeof appt.customerId === 'object' ? appt.customerId.name : 'Client';
    const sName = typeof appt.serviceId === 'object' ? appt.serviceId.name : 'Service';
    const stName = typeof appt.staffId === 'object' ? appt.staffId.name : undefined;
    const formattedDate = new Date(appt.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    try {
      setLoadingReminder(true);
      const res = await aiApi.generateReminder({
        customerName: cName,
        serviceName: sName,
        date: formattedDate,
        time: appt.startTime,
        staffName: stName
      });
      setGeneratedReminder(res.text);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate reminder', 'error');
    } finally {
      setLoadingReminder(false);
    }
  };

  // Generator 3: Review Response
  const handleGenerateReview = async () => {
    if (!reviewText.trim()) return;
    try {
      setLoadingReview(true);
      const res = await aiApi.generateReviewResponse({
        reviewText: reviewText.trim(),
        rating: reviewRating
      });
      setGeneratedReviewResponse(res.text);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate response', 'error');
    } finally {
      setLoadingReview(false);
    }
  };

  // Generator 4: Re-engagement Message
  const handleOpenReengageModal = async (cust: RetentionCustomer) => {
    setTargetCustomer({
      name: cust.name,
      daysSinceLastVisit: cust.daysSinceLastVisit,
      favoriteService: cust.favoriteService
    });
    setGeneratedReengageMsg('');
    setActiveModal('reengage');

    try {
      setLoadingReengage(true);
      const res = await aiApi.generateReengageMessage({
        name: cust.name,
        daysSinceLastVisit: cust.daysSinceLastVisit,
        favoriteService: cust.favoriteService
      });
      setGeneratedReengageMsg(res.text);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate message', 'error');
    } finally {
      setLoadingReengage(false);
    }
  };

  // Generator 5: Promotional Campaign Copy
  const handleGenerateCampaign = async () => {
    try {
      setLoadingCampaign(true);
      const res = await aiApi.generateCampaign({
        campaignType,
        targetService: campaignService,
        discountPercent: campaignDiscount,
        notes: campaignNotes.trim()
      });
      setGeneratedCampaign(res.text);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate campaign', 'error');
    } finally {
      setLoadingCampaign(false);
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-6 right-6 z-50 flex items-center space-x-3 px-5 py-3 rounded-xl shadow-lg border backdrop-blur-md transition-all ${
          notification.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' :
          notification.type === 'info' ? 'bg-blue-50 border-blue-200 text-blue-800' :
          'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {notification.type === 'error' ? <AlertCircle size={20} className="text-rose-600" /> :
           notification.type === 'info' ? <Info size={20} className="text-blue-600" /> :
           <CheckCircle2 size={20} className="text-emerald-600" />}
          <span className="font-medium text-sm">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="p-1 hover:opacity-75">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-tr from-primary to-indigo-600 rounded-2xl text-white shadow-md">
            <Bot size={26} />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">BizMate AI</h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
                <Sparkles size={10} className="mr-1" />
                Intelligence
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Your intelligent salon business assistant & client retention engine.</p>
          </div>
        </div>
        <button
          onClick={() => loadInsightsAndRetention(retentionDays)}
          className="p-2.5 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-xl border border-gray-200 transition-colors self-start sm:self-auto"
          title="Refresh business data"
        >
          <RefreshCw size={18} className={loadingRetention ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Quick Action Cards Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          onClick={() => {
            setActiveModal('reply');
            if (!generatedReply) handleGenerateReply();
          }}
          className="p-3.5 bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:border-primary hover:shadow-md transition-all text-left group flex flex-col justify-between min-h-[90px]"
        >
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl w-fit group-hover:bg-primary group-hover:text-white transition-colors">
            <MessageSquare size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-900 group-hover:text-primary transition-colors">Customer Reply</p>
            <p className="text-[10px] text-gray-500">Auto-respond to queries</p>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveModal('reminder');
            if (!generatedReminder) handleGenerateReminder();
          }}
          className="p-3.5 bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:border-primary hover:shadow-md transition-all text-left group flex flex-col justify-between min-h-[90px]"
        >
          <div className="p-2 bg-amber-50 text-amber-600 rounded-xl w-fit group-hover:bg-primary group-hover:text-white transition-colors">
            <Calendar size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-900 group-hover:text-primary transition-colors">Appt. Reminder</p>
            <p className="text-[10px] text-gray-500">Personalized notice</p>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveModal('review');
            if (!generatedReviewResponse) handleGenerateReview();
          }}
          className="p-3.5 bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:border-primary hover:shadow-md transition-all text-left group flex flex-col justify-between min-h-[90px]"
        >
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl w-fit group-hover:bg-primary group-hover:text-white transition-colors">
            <Star size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-900 group-hover:text-primary transition-colors">Review Reply</p>
            <p className="text-[10px] text-gray-500">5-star & polite feedback</p>
          </div>
        </button>

        <button
          onClick={() => {
            if (retentionCustomers.length > 0) {
              handleOpenReengageModal(retentionCustomers[0]);
            } else {
              showToast('No inactive customers at this threshold', 'info');
            }
          }}
          className="p-3.5 bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:border-primary hover:shadow-md transition-all text-left group flex flex-col justify-between min-h-[90px]"
        >
          <div className="p-2 bg-rose-50 text-rose-600 rounded-xl w-fit group-hover:bg-primary group-hover:text-white transition-colors">
            <Users size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-900 group-hover:text-primary transition-colors">Re-engagement</p>
            <p className="text-[10px] text-gray-500">Bring lapsed clients back</p>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveModal('campaign');
            if (!generatedCampaign) handleGenerateCampaign();
          }}
          className="p-3.5 bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:border-primary hover:shadow-md transition-all text-left group flex flex-col justify-between min-h-[90px]"
        >
          <div className="p-2 bg-purple-50 text-purple-600 rounded-xl w-fit group-hover:bg-primary group-hover:text-white transition-colors">
            <Megaphone size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-900 group-hover:text-primary transition-colors">Promo Campaign</p>
            <p className="text-[10px] text-gray-500">Weekend & festival copy</p>
          </div>
        </button>

        <button
          onClick={() => handleSendChat("Summarize my current salon business insights and growth opportunities.")}
          className="p-3.5 bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:border-primary hover:shadow-md transition-all text-left group flex flex-col justify-between min-h-[90px]"
        >
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl w-fit group-hover:bg-primary group-hover:text-white transition-colors">
            <Lightbulb size={18} />
          </div>
          <div>
            <p className="text-xs font-bold text-gray-900 group-hover:text-primary transition-colors">Business Insights</p>
            <p className="text-[10px] text-gray-500">AI analysis & advice</p>
          </div>
        </button>
      </div>

      {/* Main Dual-Pane Section: Left Chat / Right Insights & Retention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT PANE: AI Chat (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 shadow-sm flex flex-col h-[650px] overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                <Bot size={18} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Salon Business Intelligence</p>
                <p className="text-[11px] text-gray-500">Connected to {insightsData?.businessName || 'your salon'} MongoDB database</p>
              </div>
            </div>
            <button
              onClick={() => setMessages([messages[0]])}
              className="text-[11px] font-semibold text-gray-400 hover:text-gray-700 transition-colors"
            >
              Clear Chat
            </button>
          </div>

          {/* Chat Messages Stream */}
          <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-4 text-xs md:text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-primary text-white rounded-br-none shadow-sm'
                      : 'bg-gray-50 text-gray-800 rounded-bl-none border border-gray-100'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                </div>
                <div className="flex items-center space-x-2 mt-1 px-1">
                  <span className="text-[10px] text-gray-400">{msg.timestamp}</span>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => handleCopyText(msg.content, msg.id)}
                      className="text-gray-400 hover:text-gray-600 p-0.5 rounded"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex items-center space-x-2 text-xs text-gray-500 bg-gray-50 p-3.5 rounded-2xl border border-gray-100 w-fit animate-pulse">
                <Sparkles size={14} className="text-primary animate-spin" />
                <span>BizMate AI is analyzing your business data...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Suggested Prompts */}
          <div className="px-4 py-2 bg-gray-50/50 border-t border-gray-100 overflow-x-auto whitespace-nowrap scrollbar-none flex items-center space-x-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Try asking:</span>
            {SUGGESTED_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleSendChat(prompt)}
                className="px-2.5 py-1 text-[11px] bg-white border border-gray-200 rounded-lg text-gray-700 hover:border-primary hover:text-primary transition-all shrink-0 shadow-2xs"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            className="p-3 border-t border-gray-100 bg-white flex items-center space-x-2"
          >
            <input
              type="text"
              placeholder="Ask about revenue trends, marketing copy, inactive clients..."
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              className="flex-1 px-4 py-2.5 text-xs md:text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            <button
              type="submit"
              disabled={!inputPrompt.trim() || chatLoading}
              className="p-2.5 bg-primary text-white rounded-xl shadow hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send size={16} />
            </button>
          </form>
        </div>

        {/* RIGHT PANE: Customer Retention Hub & Insights (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Customer Retention Engine */}
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                  <Users size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Customer Retention Engine</h2>
                  <p className="text-[11px] text-gray-500">Clients you may want to re-engage</p>
                </div>
              </div>
            </div>

            {/* Inactive Cohort Filter Tabs */}
            <div className="flex items-center bg-gray-100 p-1 rounded-xl">
              {[
                { label: '30+ Days', value: 30, count: retentionCounts.count30 },
                { label: '60+ Days', value: 60, count: retentionCounts.count60 },
                { label: '90+ Days', value: 90, count: retentionCounts.count90 },
              ].map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setRetentionDays(tab.value)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center space-x-1 ${
                    retentionDays === tab.value
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-gray-200 text-gray-700 rounded-full font-bold">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Launch Campaign Button */}
            <button
              onClick={() => navigate(`/dashboard/marketing?type=reengagement&audience=inactive${retentionDays}`)}
              className="w-full py-2 bg-primary/10 hover:bg-primary hover:text-white text-primary rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 border border-primary/20 shadow-2xs"
            >
              <Megaphone size={14} />
              <span>Launch Campaign for {retentionDays}+ Days Cohort</span>
            </button>

            {/* Inactive Customers List */}
            {loadingRetention ? (
              <div className="p-8 text-center text-xs text-gray-400 space-y-2">
                <RefreshCw size={20} className="animate-spin mx-auto text-primary" />
                <p>Analyzing customer visit frequencies...</p>
              </div>
            ) : retentionCustomers.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                <p className="font-semibold text-gray-700">No lapsed customers in this cohort!</p>
                <p className="text-[11px] mt-0.5">Your clients are visiting within the last {retentionDays} days.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {retentionCustomers.slice(0, 6).map((cust) => (
                  <div
                    key={cust._id}
                    className="p-3.5 bg-gray-50/70 hover:bg-white rounded-2xl border border-gray-200/80 hover:border-primary/40 hover:shadow-sm transition-all space-y-2 group"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-bold text-xs text-gray-900">{cust.name}</p>
                        <p className="text-[11px] text-gray-500">
                          Last visit: <span className="font-semibold text-rose-600">{cust.daysSinceLastVisit} days ago</span>
                        </p>
                      </div>
                      <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                        {cust.totalVisits} visits
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-600 pt-1 border-t border-gray-200/40">
                      <span>Fav: <span className="font-semibold text-gray-800">{cust.favoriteService}</span></span>
                      <span>Spent: <span className="font-semibold text-gray-900">₹{cust.totalSpent}</span></span>
                    </div>

                    <button
                      onClick={() => handleOpenReengageModal(cust)}
                      className="w-full py-1.5 bg-white group-hover:bg-primary group-hover:text-white border border-gray-200 group-hover:border-primary rounded-xl text-xs font-semibold text-gray-700 transition-all flex items-center justify-center space-x-1 shadow-2xs"
                    >
                      <Sparkles size={12} />
                      <span>Create Personalized Message</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Insights Card */}
          {insightsData && (
            <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-5 shadow-md space-y-3">
              <div className="flex items-center space-x-2 text-amber-400">
                <Sparkles size={18} />
                <h3 className="text-xs font-bold uppercase tracking-wider">Business Highlights</h3>
              </div>
              <div className="space-y-2">
                {insightsData.insights.map((ins, i) => (
                  <div key={i} className="p-3 bg-white/10 backdrop-blur-sm rounded-xl text-xs space-y-1">
                    <p className="font-bold text-white flex items-center space-x-1.5">
                      <span>•</span>
                      <span>{ins.title}</span>
                    </p>
                    <p className="text-gray-300 text-[11px] leading-relaxed pl-3">{ins.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: CUSTOMER REPLY GENERATOR */}
      {/* ========================================================================= */}
      {activeModal === 'reply' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-lg w-full p-6 space-y-4 relative">
            <button onClick={() => setActiveModal('none')} className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <MessageSquare size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Customer Reply Generator</h3>
                <p className="text-xs text-gray-500">Draft quick, professional WhatsApp responses for client questions.</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Customer's Message</label>
                <textarea
                  rows={2}
                  value={replyCustomerMsg}
                  onChange={(e) => setReplyCustomerMsg(e.target.value)}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="e.g. Do you have discounts for hair coloring?"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Desired Tone</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['Friendly', 'Professional', 'Short', 'Warm'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setReplyTone(t)}
                      className={`py-1.5 rounded-lg font-semibold transition-all border ${
                        replyTone === t ? 'bg-primary text-white border-primary' : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Additional Context (Optional)</label>
                <input
                  type="text"
                  value={replyExtraContext}
                  onChange={(e) => setReplyExtraContext(e.target.value)}
                  placeholder="e.g. 15% discount applicable on weekdays"
                  className="w-full p-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-xs"
                />
              </div>

              <button
                onClick={handleGenerateReply}
                disabled={loadingReply}
                className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center space-x-2"
              >
                {loadingReply && <RefreshCw size={14} className="animate-spin" />}
                <span>Generate Response</span>
              </button>

              {generatedReply && (
                <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">AI Draft Preview:</span>
                    <button
                      onClick={() => handleCopyText(generatedReply, 'reply-draft')}
                      className="flex items-center space-x-1 text-primary hover:text-primary/80 font-semibold"
                    >
                      {copiedId === 'reply-draft' ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={generatedReply}
                    onChange={(e) => setGeneratedReply(e.target.value)}
                    className="w-full bg-white p-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: APPOINTMENT REMINDER GENERATOR */}
      {/* ========================================================================= */}
      {activeModal === 'reminder' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-lg w-full p-6 space-y-4 relative">
            <button onClick={() => setActiveModal('none')} className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
                <Calendar size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Appointment Reminder Generator</h3>
                <p className="text-xs text-gray-500">Pick an upcoming client booking to generate a friendly reminder.</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Select Scheduled Appointment</label>
                {appointments.length === 0 ? (
                  <p className="p-3 bg-gray-50 rounded-xl text-gray-500">No upcoming appointments found.</p>
                ) : (
                  <select
                    value={selectedApptId}
                    onChange={(e) => setSelectedApptId(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-800"
                  >
                    {appointments.map((a) => {
                      const cName = typeof a.customerId === 'object' ? a.customerId.name : 'Customer';
                      const sName = typeof a.serviceId === 'object' ? a.serviceId.name : 'Service';
                      return (
                        <option key={a._id} value={a._id}>
                          {cName} — {sName} ({new Date(a.date).toLocaleDateString()} at {a.startTime})
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              <button
                onClick={handleGenerateReminder}
                disabled={loadingReminder || appointments.length === 0}
                className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center space-x-2"
              >
                {loadingReminder && <RefreshCw size={14} className="animate-spin" />}
                <span>Generate Reminder</span>
              </button>

              {generatedReminder && (
                <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">WhatsApp Message Draft:</span>
                    <button
                      onClick={() => handleCopyText(generatedReminder, 'reminder-draft')}
                      className="flex items-center space-x-1 text-primary hover:text-primary/80 font-semibold"
                    >
                      {copiedId === 'reminder-draft' ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={generatedReminder}
                    onChange={(e) => setGeneratedReminder(e.target.value)}
                    className="w-full bg-white p-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: REVIEW RESPONSE GENERATOR */}
      {/* ========================================================================= */}
      {activeModal === 'review' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-lg w-full p-6 space-y-4 relative">
            <button onClick={() => setActiveModal('none')} className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                <Star size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Review Response Generator</h3>
                <p className="text-xs text-gray-500">Draft graceful, brand-boosting replies for online reviews.</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Rating</label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className={`p-2 rounded-xl flex items-center space-x-1 font-bold border transition-all ${
                        reviewRating === star
                          ? 'bg-amber-400 text-white border-amber-400'
                          : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <Star size={14} className={reviewRating >= star ? 'fill-current' : ''} />
                      <span>{star}★</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Customer Review</label>
                <textarea
                  rows={3}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="Paste customer review here..."
                />
              </div>

              <button
                onClick={handleGenerateReview}
                disabled={loadingReview}
                className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center space-x-2"
              >
                {loadingReview && <RefreshCw size={14} className="animate-spin" />}
                <span>Generate Response</span>
              </button>

              {generatedReviewResponse && (
                <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Response Draft:</span>
                    <button
                      onClick={() => handleCopyText(generatedReviewResponse, 'review-draft')}
                      className="flex items-center space-x-1 text-primary hover:text-primary/80 font-semibold"
                    >
                      {copiedId === 'review-draft' ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={generatedReviewResponse}
                    onChange={(e) => setGeneratedReviewResponse(e.target.value)}
                    className="w-full bg-white p-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: PERSONALIZED RE-ENGAGEMENT GENERATOR */}
      {/* ========================================================================= */}
      {activeModal === 'reengage' && targetCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-lg w-full p-6 space-y-4 relative">
            <button onClick={() => setActiveModal('none')} className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
                <Users size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Personalized Re-engagement</h3>
                <p className="text-xs text-gray-500">Tailored message for {targetCustomer.name} based on their visit history.</p>
              </div>
            </div>

            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-gray-900">{targetCustomer.name}</p>
                <p className="text-gray-500 text-[11px]">Favorite Service: <span className="font-semibold text-gray-800">{targetCustomer.favoriteService || 'General'}</span></p>
              </div>
              <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                {targetCustomer.daysSinceLastVisit} days inactive
              </span>
            </div>

            <div className="space-y-3 text-xs">
              {loadingReengage ? (
                <div className="p-8 text-center text-gray-500 space-y-2">
                  <RefreshCw size={20} className="animate-spin mx-auto text-primary" />
                  <p>Crafting personalized offer for {targetCustomer.name}...</p>
                </div>
              ) : (
                <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">WhatsApp Message Draft:</span>
                    <button
                      onClick={() => handleCopyText(generatedReengageMsg, 'reengage-draft')}
                      className="flex items-center space-x-1 text-primary hover:text-primary/80 font-semibold"
                    >
                      {copiedId === 'reengage-draft' ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy Message</span>
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={generatedReengageMsg}
                    onChange={(e) => setGeneratedReengageMsg(e.target.value)}
                    className="w-full bg-white p-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: PROMOTIONAL CAMPAIGN BUILDER */}
      {/* ========================================================================= */}
      {activeModal === 'campaign' && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-lg w-full p-6 space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setActiveModal('none')} className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                <Megaphone size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Promotional Campaign Builder</h3>
                <p className="text-xs text-gray-500">Generate high-converting WhatsApp marketing broadcasts.</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Campaign Type</label>
                <select
                  value={campaignType}
                  onChange={(e) => setCampaignType(e.target.value)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-800"
                >
                  <option value="weekend">Weekend Special Offer</option>
                  <option value="new_customer">New Client Welcome Offer</option>
                  <option value="festival">Festival / Holiday Glow Package</option>
                  <option value="birthday">Birthday Month Treat</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Featured Service</label>
                  <select
                    value={campaignService}
                    onChange={(e) => setCampaignService(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-800"
                  >
                    {services.map((s) => (
                      <option key={s._id} value={s.name}>{s.name} (₹{s.price})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Discount (% OFF)</label>
                  <input
                    type="number"
                    min="5"
                    max="90"
                    step="5"
                    value={campaignDiscount}
                    onChange={(e) => setCampaignDiscount(Number(e.target.value))}
                    className="w-full p-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Special Notes / Urgency (Optional)</label>
                <input
                  type="text"
                  value={campaignNotes}
                  onChange={(e) => setCampaignNotes(e.target.value)}
                  placeholder="e.g. Valid only for first 20 bookings"
                  className="w-full p-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-xs text-gray-800"
                />
              </div>

              <button
                onClick={handleGenerateCampaign}
                disabled={loadingCampaign}
                className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center space-x-2"
              >
                {loadingCampaign && <RefreshCw size={14} className="animate-spin" />}
                <span>Generate Campaign Copy</span>
              </button>

              {generatedCampaign && (
                <div className="p-3.5 bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-500 uppercase">Campaign Broadcast Draft:</span>
                    <button
                      onClick={() => handleCopyText(generatedCampaign, 'campaign-draft')}
                      className="flex items-center space-x-1 text-primary hover:text-primary/80 font-semibold"
                    >
                      {copiedId === 'campaign-draft' ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy</span>
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={generatedCampaign}
                    onChange={(e) => setGeneratedCampaign(e.target.value)}
                    className="w-full bg-white p-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AI;
