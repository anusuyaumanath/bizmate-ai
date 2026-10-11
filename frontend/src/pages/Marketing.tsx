import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Megaphone,
  Plus,
  Search,
  Users,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  FileText,
  Copy,
  Check,
  RefreshCw,
  ChevronRight,
  X,
  Tag,
  Trash2,
  Gift,
  Heart,
  TrendingUp,
  Award,
  Star
} from 'lucide-react';
import {
  campaignApi,
  type Campaign,
  type CampaignStats,
  type MarketingOpportunity,
  type CampaignType,
  type AudienceType,
  type CampaignStatus,
  type OfferType,
  type CampaignInput
} from '../api/campaigns';
import { serviceApi, type Service } from '../api/services';
import { settingsApi } from '../api/settings';

const CAMPAIGN_TYPES: Array<{
  id: CampaignType;
  title: string;
  description: string;
  icon: any;
}> = [
  {
    id: 'reengagement',
    title: 'Customer Re-engagement',
    description: "Reconnect with customers who haven't visited recently and bring them back.",
    icon: Users,
  },
  {
    id: 'birthday',
    title: 'Birthday Special',
    description: 'Create a special birthday greeting and reward for eligible clients.',
    icon: Gift,
  },
  {
    id: 'new_customer',
    title: 'New Customer Welcome',
    description: 'Welcome new clients with a special first-visit package or gift.',
    icon: Heart,
  },
  {
    id: 'repeat',
    title: 'Repeat Customer Reward',
    description: 'Reward loyal clients and encourage frequent appointment bookings.',
    icon: Award,
  },
  {
    id: 'service_promo',
    title: 'Service Promotion',
    description: 'Promote a selected salon service or new treatment package to clients.',
    icon: Tag,
  },
  {
    id: 'referral',
    title: 'Client Referral',
    description: 'Encourage clients to bring friends and family with referral rewards.',
    icon: TrendingUp,
  },
  {
    id: 'festival',
    title: 'Festival & Holiday',
    description: 'Promote holiday styling, festive glows, and special seasonal offers.',
    icon: Star,
  },
  {
    id: 'custom',
    title: 'Custom Promotion',
    description: 'Create a fully custom marketing message tailored to your salon goals.',
    icon: Megaphone,
  },
];

const AUDIENCE_OPTIONS: Array<{
  id: AudienceType;
  label: string;
  description: string;
}> = [
  { id: 'all', label: 'All Customers', description: 'Target your entire registered client directory.' },
  { id: 'new', label: 'New Customers', description: 'Clients registered within the last 30 days.' },
  { id: 'repeat', label: 'Repeat Customers', description: 'Loyal clients with 2 or more completed visits.' },
  { id: 'inactive30', label: 'Inactive 30+ Days', description: 'Clients whose last visit was 30 to 59 days ago.' },
  { id: 'inactive60', label: 'Inactive 60+ Days', description: 'Clients whose last visit was 60 to 89 days ago.' },
  { id: 'inactive90', label: 'Inactive 90+ Days', description: 'Lapsed clients who have not visited in 90+ days.' },
  { id: 'service', label: 'Specific Service Clients', description: 'Clients who have previously booked a specific service.' },
];

export const Marketing: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Stats & Data state
  const [stats, setStats] = useState<CampaignStats>({
    total: 0,
    draft: 0,
    scheduled: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
  });
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [opportunities, setOpportunities] = useState<MarketingOpportunity[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [businessName, setBusinessName] = useState('BizMate Salon');

  // Page loading & filter state
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'status'>('newest');

  // Toast alert
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Wizard form state
  const [wizardType, setWizardType] = useState<CampaignType>('reengagement');
  const [wizardAudience, setWizardAudience] = useState<AudienceType>('inactive60');
  const [wizardServiceId, setWizardServiceId] = useState<string>('');
  const [audienceCount, setAudienceCount] = useState<number>(0);
  const [loadingAudienceCount, setLoadingAudienceCount] = useState<boolean>(false);

  const [campaignName, setCampaignName] = useState('60-Day Customer Re-engagement');
  const [offerType, setOfferType] = useState<OfferType>('percentage');
  const [offerValue, setOfferValue] = useState('15');
  const [messageGoal, setMessageGoal] = useState('Bring customer back');
  const [selectedTone, setSelectedTone] = useState('Friendly');

  const [aiTitle, setAiTitle] = useState('');
  const [aiMessage, setAiMessage] = useState('');
  const [aiCta, setAiCta] = useState('Book your appointment today');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Schedule modal input inside wizard step 6
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('10:00');
  const [savingCampaign, setSavingCampaign] = useState(false);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Load all initial marketing dashboard data
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, campaignsData, oppsData, servicesData, settingsData] = await Promise.all([
        campaignApi.getCampaignStats(),
        campaignApi.getCampaigns({ status: statusFilter, search: searchQuery, sort: sortBy }),
        campaignApi.getOpportunities(),
        serviceApi.getServices(),
        settingsApi.getSettings().catch(() => null),
      ]);

      setStats(statsData);
      setCampaigns(campaignsData);
      setOpportunities(oppsData.opportunities || []);
      setServices(servicesData.filter((s: Service) => s.isActive));

      if (settingsData?.profile?.name) {
        setBusinessName(settingsData.profile.name);
      }
      if (settingsData?.aiPreferences?.tone) {
        setSelectedTone(settingsData.aiPreferences.tone);
      }
    } catch (err: any) {
      console.error('Failed to load marketing dashboard data', err);
      showToast('error', 'Failed to load marketing data');
    } finally {
      setLoading(false);
    }
  };

  // Reload campaigns when filters change
  const reloadCampaignsOnly = async () => {
    try {
      const campaignsData = await campaignApi.getCampaigns({
        status: statusFilter,
        search: searchQuery,
        sort: sortBy,
      });
      setCampaigns(campaignsData);
    } catch (err) {
      console.error('Failed to filter campaigns', err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    reloadCampaignsOnly();
  }, [statusFilter, searchQuery, sortBy]);

  // Handle deep-link parameters from AI Retention page
  useEffect(() => {
    const urlType = searchParams.get('type') as CampaignType;
    const urlAudience = searchParams.get('audience') as AudienceType;
    if (urlType || urlAudience) {
      if (urlType && CAMPAIGN_TYPES.some(t => t.id === urlType)) {
        setWizardType(urlType);
      }
      if (urlAudience && AUDIENCE_OPTIONS.some(a => a.id === urlAudience)) {
        setWizardAudience(urlAudience);
      }
      setIsWizardOpen(true);
      setWizardStep(1);
    }
  }, [searchParams]);

  // Update dynamic audience count whenever audience or service changes
  useEffect(() => {
    if (!isWizardOpen) return;
    const fetchAudience = async () => {
      try {
        setLoadingAudienceCount(true);
        const res = await campaignApi.getAudienceCount(wizardAudience, wizardServiceId);
        setAudienceCount(res.count);
      } catch (err) {
        console.error('Failed to fetch audience count', err);
        setAudienceCount(0);
      } finally {
        setLoadingAudienceCount(false);
      }
    };
    fetchAudience();
  }, [wizardAudience, wizardServiceId, isWizardOpen]);

  // Auto-fill default campaign name based on type & audience
  useEffect(() => {
    const typeObj = CAMPAIGN_TYPES.find(t => t.id === wizardType);
    const audObj = AUDIENCE_OPTIONS.find(a => a.id === wizardAudience);
    if (typeObj && audObj) {
      setCampaignName(`${audObj.label} — ${typeObj.title}`);
    }
  }, [wizardType, wizardAudience]);

  // Trigger AI content generation
  const handleGenerateAi = async () => {
    try {
      setGeneratingAi(true);
      const targetServiceObj = services.find(s => s._id === wizardServiceId);
      const discountNum = offerType === 'percentage' ? parseInt(offerValue) || undefined : undefined;

      const res = await campaignApi.generateCampaignContent({
        campaignType: wizardType,
        targetService: targetServiceObj?.name,
        discountPercent: discountNum,
        notes: `Goal: ${messageGoal}, Offer: ${offerType} ${offerValue}, Tone: ${selectedTone}`,
      });

      setAiTitle(`${businessName} Special Offer`);
      setAiMessage(res.text);
      setAiCta('Book your appointment today');
      showToast('success', 'AI content generated successfully');
    } catch (err: any) {
      console.error('Failed to generate AI campaign copy', err);
      showToast('error', 'Error generating AI campaign copy');
    } finally {
      setGeneratingAi(false);
    }
  };

  // Open creation wizard with optional opportunity pre-selection
  const handleOpenWizardWithOpportunity = (opp?: MarketingOpportunity) => {
    if (opp) {
      if (opp.campaignType) setWizardType(opp.campaignType);
      if (opp.audienceType) setWizardAudience(opp.audienceType);
      if (opp.serviceId) setWizardServiceId(opp.serviceId);
    }
    setWizardStep(1);
    setIsWizardOpen(true);
  };

  // Save as Draft or Schedule Campaign
  const handleSaveCampaign = async (status: 'draft' | 'scheduled') => {
    if (!campaignName.trim()) {
      showToast('error', 'Campaign name is required');
      return;
    }
    if (!aiMessage.trim()) {
      showToast('error', 'Campaign message is required');
      return;
    }

    let scheduledAtStr: string | undefined = undefined;
    if (status === 'scheduled') {
      if (!scheduleDate) {
        showToast('error', 'Please select a scheduled date');
        return;
      }
      const combinedDateTime = new Date(`${scheduleDate}T${scheduleTime}:00`);
      if (combinedDateTime.getTime() <= Date.now()) {
        showToast('error', 'Scheduled date and time must be in the future');
        return;
      }
      scheduledAtStr = combinedDateTime.toISOString();
    }

    try {
      setSavingCampaign(true);
      const inputData: CampaignInput = {
        name: campaignName.trim(),
        type: wizardType,
        audienceType: wizardAudience,
        serviceId: wizardServiceId || undefined,
        offerType,
        offerValue,
        goal: messageGoal,
        tone: selectedTone,
        title: aiTitle,
        message: aiMessage.trim(),
        callToAction: aiCta,
        status,
        scheduledAt: scheduledAtStr,
      };

      await campaignApi.createCampaign(inputData);
      showToast('success', status === 'scheduled' ? 'Campaign scheduled successfully!' : 'Campaign saved as draft');
      setIsWizardOpen(false);
      // Reset search params if deep-linked
      if (searchParams.toString()) setSearchParams({});
      loadDashboardData();
    } catch (err: any) {
      console.error('Failed to save campaign', err);
      showToast('error', err.message || 'Failed to save campaign');
    } finally {
      setSavingCampaign(false);
    }
  };

  // Cancel Campaign
  const handleCancelCampaign = async (id: string) => {
    try {
      await campaignApi.cancelCampaign(id);
      showToast('success', 'Campaign cancelled');
      if (isDetailModalOpen) setIsDetailModalOpen(false);
      loadDashboardData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to cancel campaign');
    }
  };

  // Delete Draft Campaign
  const handleDeleteCampaign = async (id: string) => {
    try {
      await campaignApi.deleteCampaign(id);
      showToast('success', 'Draft campaign deleted');
      if (isDetailModalOpen) setIsDetailModalOpen(false);
      loadDashboardData();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to delete campaign');
    }
  };

  // Status Badge Component
  const renderStatusBadge = (status: CampaignStatus) => {
    const configMap: Record<CampaignStatus, { bg: string; label: string; icon: any }> = {
      draft: { bg: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Draft', icon: FileText },
      scheduled: { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: 'Scheduled', icon: Clock },
      active: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Active', icon: CheckCircle2 },
      completed: { bg: 'bg-purple-50 text-purple-700 border-purple-200', label: 'Completed', icon: Sparkles },
      cancelled: { bg: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Cancelled', icon: XCircle },
    };

    const config = configMap[status] || { bg: 'bg-gray-100 text-gray-700 border-gray-200', label: status, icon: AlertCircle };
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.bg}`}>
        <Icon size={12} />
        <span>{config.label}</span>
      </span>
    );
  };

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 p-4 rounded-2xl shadow-xl flex items-center space-x-3 text-xs font-semibold text-white animate-bounce ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200/80">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center space-x-2">
            <Megaphone className="text-primary" size={26} />
            <span>Marketing</span>
          </h1>
          <p className="text-xs md:text-sm text-gray-500 mt-1">
            Create targeted campaigns, re-engage customers, and grow repeat visits.
          </p>
        </div>

        <button
          onClick={() => handleOpenWizardWithOpportunity()}
          className="flex items-center justify-center space-x-2 px-5 py-3 bg-primary text-white text-xs md:text-sm font-semibold rounded-2xl hover:bg-primary/90 transition-all shadow-md hover:shadow-lg active:scale-98 shrink-0"
        >
          <Plus size={18} />
          <span>Create Campaign</span>
        </button>
      </div>

      {/* TOP SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Campaigns', count: stats.total, color: 'text-gray-900', bg: 'bg-white' },
          { label: 'Draft Campaigns', count: stats.draft, color: 'text-slate-700', bg: 'bg-slate-50/60' },
          { label: 'Scheduled', count: stats.scheduled, color: 'text-indigo-600', bg: 'bg-indigo-50/40' },
          { label: 'Active', count: stats.active, color: 'text-emerald-600', bg: 'bg-emerald-50/40' },
          { label: 'Completed', count: stats.completed, color: 'text-purple-600', bg: 'bg-purple-50/40' },
        ].map((c, idx) => (
          <div key={idx} className={`p-4 md:p-5 rounded-2xl border border-gray-200/80 shadow-2xs ${c.bg} space-y-1`}>
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{c.label}</p>
            <p className={`text-2xl md:text-3xl font-extrabold ${c.color}`}>
              {loading ? '...' : c.count}
            </p>
          </div>
        ))}
      </div>

      {/* AI MARKETING OPPORTUNITIES SECTION */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">AI Marketing Opportunities</h2>
              <p className="text-xs text-gray-500">Automated insights generated from your live business data</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-gray-400 bg-white rounded-3xl border border-gray-200 space-y-2">
            <RefreshCw size={20} className="animate-spin mx-auto text-primary" />
            <p>Analyzing customer retention & booking patterns...</p>
          </div>
        ) : opportunities.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-3xl border border-dashed border-gray-200 space-y-2">
            <AlertCircle size={28} className="mx-auto text-gray-400" />
            <h3 className="text-sm font-bold text-gray-800">Not enough customer data yet.</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Add customer visits and appointment records to generate automated marketing opportunities.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {opportunities.map(opp => (
              <div
                key={opp.id}
                className="p-5 bg-gradient-to-br from-white to-gray-50/80 rounded-3xl border border-gray-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 bg-primary/10 text-primary text-[10px] font-bold uppercase rounded-full tracking-wider">
                      AI Opportunity
                    </span>
                    <Sparkles size={16} className="text-amber-500" />
                  </div>
                  <h3 className="text-sm md:text-base font-bold text-gray-900 group-hover:text-primary transition-colors">
                    {opp.title}
                  </h3>
                  <p className="text-xs text-gray-600 leading-relaxed">{opp.description}</p>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-[11px] text-gray-500 font-medium">Recommended Action</span>
                  <button
                    onClick={() => handleOpenWizardWithOpportunity(opp)}
                    className="px-3.5 py-1.5 bg-primary/10 hover:bg-primary hover:text-white text-primary text-xs font-bold rounded-xl transition-all flex items-center space-x-1"
                  >
                    <span>Create Campaign</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CAMPAIGN HISTORY & LIST SECTION */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Campaign History</h2>
            <p className="text-xs text-gray-500">Manage and track your marketing campaigns</p>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search campaigns..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 w-full sm:w-48"
              />
            </div>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"
            >
              <option value="newest">Sort by Newest</option>
              <option value="oldest">Sort by Oldest</option>
              <option value="status">Sort by Status</option>
            </select>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 border-b border-gray-100 scrollbar-none">
          {['all', 'draft', 'scheduled', 'active', 'completed', 'cancelled'].map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all ${
                statusFilter === f
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* CAMPAIGN TABLE / CARDS */}
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-400 space-y-2">
            <RefreshCw size={24} className="animate-spin mx-auto text-primary" />
            <p>Loading campaigns...</p>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-12 text-center bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 space-y-3">
            <Megaphone size={32} className="mx-auto text-gray-400" />
            <h3 className="text-base font-bold text-gray-800">No campaigns found</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {statusFilter !== 'all'
                ? `No campaigns with status '${statusFilter}'.`
                : 'Create your first campaign to reconnect with customers and promote your services.'}
            </p>
            {statusFilter === 'all' && (
              <button
                onClick={() => handleOpenWizardWithOpportunity()}
                className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-all inline-flex items-center space-x-1"
              >
                <Plus size={16} />
                <span>Create Campaign</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-600">
              <thead className="bg-gray-50/70 text-gray-500 font-bold uppercase tracking-wider border-b border-gray-200/60">
                <tr>
                  <th className="py-3 px-4">Campaign Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Target Audience</th>
                  <th className="py-3 px-4 text-center">Recipients</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaigns.map(camp => {
                  const typeObj = CAMPAIGN_TYPES.find(t => t.id === camp.type);
                  const audObj = AUDIENCE_OPTIONS.find(a => a.id === camp.audienceType);
                  return (
                    <tr key={camp._id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-gray-900 max-w-[200px] truncate">
                        {camp.name}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-gray-700 whitespace-nowrap">
                        {typeObj?.title || camp.type}
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 whitespace-nowrap">
                        {audObj?.label || camp.audienceType}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-gray-800">
                        {camp.audienceCount}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderStatusBadge(camp.status)}
                      </td>
                      <td className="py-3.5 px-4 text-gray-500 whitespace-nowrap">
                        {new Date(camp.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          onClick={() => {
                            setSelectedCampaign(camp);
                            setIsDetailModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold transition-all"
                        >
                          View
                        </button>

                        {camp.status === 'draft' && (
                          <button
                            onClick={() => handleDeleteCampaign(camp._id)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                            title="Delete Draft"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                        {(camp.status === 'scheduled' || camp.status === 'active') && (
                          <button
                            onClick={() => handleCancelCampaign(camp._id)}
                            className="px-2 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg text-xs font-semibold transition-all"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: CAMPAIGN DETAIL VIEW */}
      {isDetailModalOpen && selectedCampaign && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl animate-fade-in">
            <div className="flex items-start justify-between pb-4 border-b border-gray-100">
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-xl font-bold text-gray-900">{selectedCampaign.name}</h2>
                  {renderStatusBadge(selectedCampaign.status)}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Created on{' '}
                  {new Date(selectedCampaign.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-xl"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-2xl text-xs">
              <div>
                <span className="text-gray-400 font-medium">Campaign Type</span>
                <p className="font-bold text-gray-800 capitalize mt-0.5">{selectedCampaign.type}</p>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Audience</span>
                <p className="font-bold text-gray-800 capitalize mt-0.5">{selectedCampaign.audienceType}</p>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Recipients</span>
                <p className="font-bold text-indigo-600 mt-0.5">{selectedCampaign.audienceCount} clients</p>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Scheduled For</span>
                <p className="font-bold text-gray-800 mt-0.5">
                  {selectedCampaign.scheduledAt
                    ? new Date(selectedCampaign.scheduledAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Not Scheduled'}
                </p>
              </div>
            </div>

            {/* Message Preview Box */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-700">Message Content Preview</label>
              <div className="p-5 bg-gradient-to-b from-emerald-50/50 to-white rounded-2xl border border-emerald-200/60 text-xs text-gray-800 space-y-3 whitespace-pre-wrap font-sans leading-relaxed">
                <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800 border-b border-emerald-100 pb-2">
                  <span>{businessName}</span>
                  <span className="text-[10px] text-emerald-600 font-normal">Message Preview</span>
                </div>
                {selectedCampaign.title && (
                  <p className="font-bold text-gray-900">{selectedCampaign.title}</p>
                )}
                <p>{selectedCampaign.message}</p>
                {selectedCampaign.callToAction && (
                  <div className="pt-2 text-center">
                    <span className="inline-block px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs shadow-xs">
                      {selectedCampaign.callToAction}
                    </span>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-gray-400 italic text-center">
                Preview — No external messages have been sent.
              </p>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <div>
                {selectedCampaign.status === 'draft' && (
                  <button
                    onClick={() => handleDeleteCampaign(selectedCampaign._id)}
                    className="px-4 py-2 bg-rose-50 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-100 transition-all"
                  >
                    Delete Draft
                  </button>
                )}
                {(selectedCampaign.status === 'scheduled' || selectedCampaign.status === 'active') && (
                  <button
                    onClick={() => handleCancelCampaign(selectedCampaign._id)}
                    className="px-4 py-2 bg-rose-50 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-100 transition-all"
                  >
                    Cancel Campaign
                  </button>
                )}
              </div>

              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="px-5 py-2 bg-gray-100 text-gray-700 text-xs font-bold rounded-xl hover:bg-gray-200 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: 6-STEP CREATE CAMPAIGN WIZARD */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 md:p-8 space-y-6 max-h-[92vh] overflow-y-auto shadow-2xl">
            {/* Wizard Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Campaign Creation Wizard</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Step {wizardStep} of 6 —{' '}
                  {[
                    'Select Campaign Type',
                    'Choose Target Audience',
                    'Campaign Details',
                    'AI Message Generator',
                    'Message Preview',
                    'Schedule & Save',
                  ][wizardStep - 1]}
                </p>
              </div>
              <button
                onClick={() => setIsWizardOpen(false)}
                className="p-2 text-gray-400 hover:bg-gray-100 rounded-xl"
              >
                <X size={20} />
              </button>
            </div>

            {/* Step Progress Bar */}
            <div className="grid grid-cols-6 gap-2">
              {[1, 2, 3, 4, 5, 6].map(stepNum => (
                <div
                  key={stepNum}
                  className={`h-1.5 rounded-full transition-all ${
                    stepNum <= wizardStep ? 'bg-primary' : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>

            {/* STEP 1: CAMPAIGN TYPE */}
            {wizardStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-800">1. Select Campaign Goal & Type</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CAMPAIGN_TYPES.map(typeItem => {
                    const Icon = typeItem.icon;
                    const isSelected = wizardType === typeItem.id;
                    return (
                      <div
                        key={typeItem.id}
                        onClick={() => setWizardType(typeItem.id)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-2 ${
                          isSelected
                            ? 'bg-primary/10 border-primary text-primary shadow-xs'
                            : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <Icon size={18} className={isSelected ? 'text-primary' : 'text-gray-400'} />
                          <p className="font-bold text-xs md:text-sm">{typeItem.title}</p>
                        </div>
                        <p className="text-[11px] text-gray-500 leading-relaxed">{typeItem.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: AUDIENCE */}
            {wizardStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-gray-800">2. Select Target Customer Audience</h3>
                  <p className="text-xs text-gray-500">Audience counts are calculated dynamically from your live MongoDB client database.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {AUDIENCE_OPTIONS.map(audItem => {
                    const isSelected = wizardAudience === audItem.id;
                    return (
                      <div
                        key={audItem.id}
                        onClick={() => setWizardAudience(audItem.id)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-1.5 ${
                          isSelected
                            ? 'bg-primary/10 border-primary text-primary shadow-xs'
                            : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        <p className="font-bold text-xs md:text-sm">{audItem.label}</p>
                        <p className="text-[11px] text-gray-500 leading-relaxed">{audItem.description}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Optional Service Selector */}
                {wizardAudience === 'service' && (
                  <div className="p-4 bg-gray-50 rounded-2xl space-y-2 border border-gray-200">
                    <label className="text-xs font-bold text-gray-800">Select Salon Service</label>
                    <select
                      value={wizardServiceId}
                      onChange={e => setWizardServiceId(e.target.value)}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">-- Choose a service --</option>
                      {services.map(s => (
                        <option key={s._id} value={s._id}>
                          {s.name} ({s.category || 'General'}) — ₹{s.price}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Audience Count Display */}
                <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-indigo-900">Estimated Target Recipients:</span>
                  <span className="font-extrabold text-indigo-700 text-sm">
                    {loadingAudienceCount ? (
                      <span className="flex items-center space-x-1">
                        <RefreshCw size={12} className="animate-spin" />
                        <span>Calculating...</span>
                      </span>
                    ) : (
                      `${audienceCount} clients`
                    )}
                  </span>
                </div>
              </div>
            )}

            {/* STEP 3: DETAILS */}
            {wizardStep === 3 && (
              <div className="space-y-4 text-xs">
                <h3 className="text-sm font-bold text-gray-800">3. Campaign Details & Offer</h3>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Campaign Name *</label>
                  <input
                    type="text"
                    value={campaignName}
                    onChange={e => setCampaignName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g. 60-Day Customer Re-engagement"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-gray-700">Offer Type</label>
                    <select
                      value={offerType}
                      onChange={e => setOfferType(e.target.value as OfferType)}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="none">No Offer</option>
                      <option value="percentage">Percentage Discount (%)</option>
                      <option value="fixed">Fixed Discount (₹)</option>
                      <option value="free_addon">Free Add-On Service</option>
                      <option value="custom">Custom Offer</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-gray-700">Offer Value</label>
                    <input
                      type="text"
                      value={offerValue}
                      onChange={e => setOfferValue(e.target.value)}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="e.g. 15 or Free Conditioning"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-gray-700">Campaign Goal</label>
                    <select
                      value={messageGoal}
                      onChange={e => setMessageGoal(e.target.value)}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="Bring customer back">Bring customer back</option>
                      <option value="Promote service">Promote service</option>
                      <option value="Increase bookings">Increase bookings</option>
                      <option value="Introduce new service">Introduce new service</option>
                      <option value="Referral">Referral</option>
                      <option value="Birthday greeting">Birthday greeting</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-gray-700">AI Assistant Tone</label>
                    <select
                      value={selectedTone}
                      onChange={e => setSelectedTone(e.target.value)}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="Friendly">Friendly (Default)</option>
                      <option value="Professional">Professional</option>
                      <option value="Premium">Premium</option>
                      <option value="Conversational">Conversational</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: AI CONTENT GENERATION */}
            {wizardStep === 4 && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-gray-800">4. AI Message Generation</h3>
                  <button
                    type="button"
                    onClick={handleGenerateAi}
                    disabled={generatingAi}
                    className="px-4 py-2 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all flex items-center space-x-1 shadow-xs disabled:opacity-50"
                  >
                    <Sparkles size={14} className={generatingAi ? 'animate-spin' : ''} />
                    <span>{generatingAi ? 'Generating...' : aiMessage ? 'Regenerate Copy' : 'Generate with AI'}</span>
                  </button>
                </div>

                {!aiMessage && (
                  <div className="p-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 space-y-2">
                    <Sparkles size={28} className="mx-auto text-amber-500" />
                    <p className="font-bold text-gray-800">Ready to draft campaign copy!</p>
                    <p className="text-gray-500 max-w-sm mx-auto">
                      Click 'Generate with AI' above to draft customized, engaging promotional copy using your salon preferences.
                    </p>
                  </div>
                )}

                {aiMessage && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-gray-700">Campaign Header / Title</label>
                      <input
                        type="text"
                        value={aiTitle}
                        onChange={e => setAiTitle(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-gray-700">Promotional Message Body *</label>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(aiMessage);
                            setIsCopied(true);
                            setTimeout(() => setIsCopied(false), 2000);
                          }}
                          className="text-primary font-bold flex items-center space-x-1 hover:underline"
                        >
                          {isCopied ? <Check size={12} /> : <Copy size={12} />}
                          <span>{isCopied ? 'Copied!' : 'Copy Text'}</span>
                        </button>
                      </div>
                      <textarea
                        rows={6}
                        value={aiMessage}
                        onChange={e => setAiMessage(e.target.value)}
                        className="w-full p-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 leading-relaxed"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-gray-700">Call-to-Action (CTA)</label>
                      <input
                        type="text"
                        value={aiCta}
                        onChange={e => setAiCta(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 5: PREVIEW */}
            {wizardStep === 5 && (
              <div className="space-y-4 text-xs">
                <h3 className="text-sm font-bold text-gray-800">5. Campaign Preview</h3>

                {/* Realistic Phone Card Preview */}
                <div className="max-w-md mx-auto bg-slate-900 rounded-3xl p-4 text-white shadow-xl space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-gray-400 border-b border-white/10 pb-2">
                    <span className="font-bold text-white">{businessName}</span>
                    <span>Preview</span>
                  </div>

                  <div className="p-4 bg-emerald-950/60 border border-emerald-500/30 rounded-2xl text-emerald-100 space-y-2 whitespace-pre-wrap leading-relaxed font-sans">
                    {aiTitle && <p className="font-bold text-white text-sm">{aiTitle}</p>}
                    <p>{aiMessage || 'No message generated yet.'}</p>
                    {aiCta && (
                      <div className="pt-2 text-center">
                        <span className="inline-block px-4 py-2 bg-emerald-500 text-slate-950 font-extrabold rounded-xl text-xs">
                          {aiCta}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400">
                    <span>Target: {AUDIENCE_OPTIONS.find(a => a.id === wizardAudience)?.label}</span>
                    <span className="font-bold text-emerald-400">{audienceCount} clients</span>
                  </div>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl text-center text-xs font-semibold">
                  Preview — No messages have been sent.
                </div>
              </div>
            )}

            {/* STEP 6: SCHEDULE & SAVE */}
            {wizardStep === 6 && (
              <div className="space-y-6 text-xs">
                <h3 className="text-sm font-bold text-gray-800">6. Schedule or Save Campaign</h3>

                <div className="p-5 bg-gray-50 rounded-2xl border border-gray-200 space-y-4">
                  <h4 className="font-bold text-gray-900">Schedule Optional Campaign Launch</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-gray-700">Schedule Date</label>
                      <input
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={scheduleDate}
                        onChange={e => setScheduleDate(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-gray-700">Schedule Time</label>
                      <input
                        type="time"
                        value={scheduleTime}
                        onChange={e => setScheduleTime(e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-blue-50 border border-blue-200 text-blue-800 rounded-2xl text-xs space-y-1">
                  <p className="font-bold">Messaging Integration Notice:</p>
                  <p className="text-[11px]">
                    Messaging integration coming soon. Scheduled campaigns will be tracked in your salon marketing history. No external SMS or WhatsApp messages will be sent.
                  </p>
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <button
                type="button"
                disabled={wizardStep === 1 || savingCampaign}
                onClick={() => setWizardStep(s => Math.max(1, s - 1))}
                className="px-4 py-2.5 bg-gray-100 text-gray-700 text-xs font-semibold rounded-xl hover:bg-gray-200 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Back
              </button>

              <div className="flex items-center space-x-2">
                {wizardStep < 6 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (wizardStep === 4 && !aiMessage) {
                        handleGenerateAi();
                      }
                      setWizardStep(s => Math.min(6, s + 1));
                    }}
                    className="px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs"
                  >
                    Continue
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={savingCampaign}
                      onClick={() => handleSaveCampaign('draft')}
                      className="px-5 py-2.5 bg-slate-800 text-white text-xs font-semibold rounded-xl hover:bg-slate-900 transition-all disabled:opacity-50"
                    >
                      {savingCampaign ? 'Saving...' : 'Save as Draft'}
                    </button>
                    <button
                      type="button"
                      disabled={savingCampaign}
                      onClick={() => handleSaveCampaign('scheduled')}
                      className="px-6 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50"
                    >
                      {savingCampaign ? 'Scheduling...' : 'Schedule Campaign'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Marketing;
