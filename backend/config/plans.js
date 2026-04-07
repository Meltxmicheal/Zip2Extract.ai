const PLANS = {
  free: {
    name: 'Free',
    maxFileSize: 25 * 1024 * 1024,
    maxUploads: 5,
    aiRequests: 3,
    price: 0,
    features: ['25MB upload limit', '5 uploads/month', '3 AI explanations', 'Basic editor']
  },
  basic: {
    name: 'Basic',
    maxFileSize: 500 * 1024 * 1024,
    maxUploads: 50,
    aiRequests: 50,
    price: 299,
    features: ['500MB upload limit', '50 uploads/month', '50 AI explanations', 'All editor features']
  },
  pro: {
    name: 'Pro',
    maxFileSize: 2 * 1024 * 1024 * 1024,
    maxUploads: 200,
    aiRequests: 200,
    price: 999,
    features: ['2GB upload limit', '200 uploads/month', '200 AI requests', 'Save edited files', 'Priority support']
  },
  premium: {
    name: 'Premium',
    maxFileSize: Infinity,
    maxUploads: Infinity,
    aiRequests: Infinity,
    price: 2499,
    features: ['Unlimited uploads', 'Unlimited AI', 'Cloud storage', 'Team features', 'Admin dashboard']
  }
};
module.exports = PLANS;
