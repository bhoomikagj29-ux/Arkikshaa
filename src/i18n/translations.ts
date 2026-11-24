import type { Language } from '../types/arviksha';

export const TRANSLATIONS: Record<
  Language,
  {
    brand: string;
    tagline: string;
    welcomeTitle: string;
    welcomeSubtitle: string;
    farmerBtnTitle: string;
    farmerBtnSub: string;
    communityBtnTitle: string;
    communityBtnSub: string;
    navHowItWorks: string;
    navMarketPrices: string;
    navKrishiAI: string;
    backToHome: string;
    signInTitle: string;
    signInFarmerDesc: string;
    signInCommunityDesc: string;
    continueWithGoogle: string;
    loginTab: string;
    registerTab: string;
    loginWithGoogle: string;
    loginWithUserId: string;
    registerWithUserId: string;
    userIdLabel: string;
    addressLabel: string;
    passwordLabel: string;
    confirmPasswordLabel: string;
    loginBtn: string;
    registerBtn: string;
    signOut: string;
    logoutBtn: string;
    logoutConfirmTitle: string;
    logoutConfirmDesc: string;
    yesLogout: string;
    loggedOutBanner: string;
    farmerRegTitle: string;
    farmerRegSub: string;
    communityRegTitle: string;
    communityRegSub: string;
    fullName: string;
    mobileNumber: string;
    state: string;
    district: string;
    villageLocality: string;
    farmingType: string;
    profilePhoto: string;
    sharePhoneLabel: string;
    mainCrops: string;
    saveProfile: string;
    editProfile: string;
    companyName: string;
    contactPerson: string;
    emailAddress: string;
    industryType: string;
    businessAddress: string;
    farmerDashTitle: string;
    farmerDashSub: string;
    featBarterTitle: string;
    featBarterDesc: string;
    featIndustryTitle: string;
    featIndustryDesc: string;
    featPricesTitle: string;
    featPricesDesc: string;
    featAiTitle: string;
    featAiDesc: string;
    navHome: string;
    navBarter: string;
    navCommunity: string;
    navMessages: string;
    navPrices: string;
    navAssistant: string;
    navProfile: string;
    navBrowseCrops: string;
    navCommunityFeed: string;
    navMyInquiries: string;
    navConnectedFarmers: string;
    communityDashTitle: string;
    communityDashSub: string;
    communityFeedTitle: string;
    communityFeedSub: string;
    createCommunityPost: string;
    allDistricts: string;
    myDistrict: string;
    catAll: string;
    catProductAvailable: string;
    catProductRequired: string;
    catBarterRequest: string;
    catMachinery: string;
    catSeedsFertilizers: string;
    addSurplusCrop: string;
    findExchangePartners: string;
    smartMatchesFound: string;
    barterMatchBanner: string;
    connectWithFarmer: string;
    contactFarmer: string;
    viewDetails: string;
    sellSurplusTitle: string;
    cropName: string;
    quantity: string;
    unit: string;
    cropPhoto: string;
    cropCondition: string;
    requiredCrop: string;
    requiredQuantity: string;
    cashPreference: string;
    expectedPrice: string;
    availableDate: string;
    notes: string;
    submitListing: string;
    myListings: string;
    requestsInbox: string;
    accept: string;
    reject: string;
    cancel: string;
    markCompleted: string;
    openChat: string;
    sendRequest: string;
    sendInquiry: string;
    notificationsTitle: string;
    notificationCenterTitle: string;
    markAllRead: string;
    markAsRead: string;
    deleteNotification: string;
    noNotifications: string;
    notifCatAll: string;
    notifCatBarter: string;
    notifCatCommunity: string;
    notifCatMessages: string;
    notifCatUpdates: string;
    messagesTitle: string;
    messagesSub: string;
    msgFilterAll: string;
    msgFilterRecent: string;
    msgFilterUnread: string;
    msgFilterBarter: string;
    msgFilterCommunity: string;
    messagesEmpty: string;
    messageFarmerBtn: string;
    replyBtn: string;
    viewRequestBtn: string;
    searchPlaceholder: string;
    clearFilters: string;
    loading: string;
    noListingsYet: string;
  }
> = {
  en: {
    brand: 'ARVIKSHA',
    tagline: 'Turning Agricultural Surplus into Opportunities.',
    welcomeTitle: 'Welcome to Arviksha',
    welcomeSubtitle:
      "Don't let your hard work go to waste. Connect, exchange, and give your surplus crops a new purpose.",
    farmerBtnTitle: 'FARMER',
    farmerBtnSub: 'Exchange your crops, find buyers, and check market prices.',
    communityBtnTitle: 'COMMUNITY',
    communityBtnSub: 'Discover surplus crops and connect directly with farmers.',
    navHowItWorks: 'How It Works',
    navMarketPrices: 'Market Prices',
    navKrishiAI: 'Krishi AI',
    backToHome: 'Back to Home',
    signInTitle: 'Farmer Account Access',
    signInFarmerDesc:
      'Log in or create a new Farmer account using Google or a simple User ID & password.',
    signInCommunityDesc:
      'Sign in with your Google account to register your company and connect directly with farmers.',
    continueWithGoogle: 'Continue with Google',
    loginTab: 'Login',
    registerTab: 'Register',
    loginWithGoogle: 'Login with Google',
    loginWithUserId: 'Login with User ID',
    registerWithUserId: 'Register with User ID',
    userIdLabel: 'Unique User ID',
    addressLabel: 'Address',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm Password',
    loginBtn: 'Login',
    registerBtn: 'Register',
    signOut: 'Logout',
    logoutBtn: 'Logout',
    logoutConfirmTitle: 'Are you sure you want to log out?',
    logoutConfirmDesc:
      'Your farmer profile, crop listings, community posts, and barter requests stay safely saved. You can log back in anytime.',
    yesLogout: 'Yes, Logout',
    loggedOutBanner: 'You have been logged out safely. Log in again or switch accounts below.',
    farmerRegTitle: 'Farmer Registration',
    farmerRegSub: 'Share a few simple details so nearby farmers and buyers can connect with you.',
    communityRegTitle: 'Community & Industry Registration',
    communityRegSub: 'Register your processing unit, mill, or agro-business to source surplus produce.',
    fullName: "Farmer's Name",
    mobileNumber: 'Mobile Number',
    state: 'State',
    district: 'District',
    villageLocality: 'Village / Locality',
    farmingType: 'Farming Type',
    profilePhoto: 'Profile Picture (optional)',
    sharePhoneLabel: 'Allow connected farmers/buyers to view my mobile number upon request acceptance',
    mainCrops: 'Main Crops Cultivated (comma-separated)',
    saveProfile: 'Save Profile',
    editProfile: 'Update Profile Details',
    companyName: 'Company / Organization Name',
    contactPerson: "Contact Person's Name",
    emailAddress: 'Email Address',
    industryType: 'Industry Type',
    businessAddress: 'Business Address',
    farmerDashTitle: 'Farmer Workspace',
    farmerDashSub: 'Choose what you would like to do today with your harvest.',
    featBarterTitle: 'Barter Exchange',
    featBarterDesc: 'Exchange your surplus crops directly with other farmers who need them.',
    featIndustryTitle: 'Community & Industry Buyers',
    featIndustryDesc: 'Share updates in the district feed and connect directly with buyers and farmers.',
    featPricesTitle: "Today's Market Prices",
    featPricesDesc: 'Check mandi minimum, maximum, and modal prices in ₹ per quintal.',
    featAiTitle: 'AI Krishi Assistant',
    featAiDesc: 'Ask questions by voice or text in Kannada or English and hear answers aloud.',
    navHome: 'Home',
    navBarter: 'Barter',
    navCommunity: 'Community',
    navMessages: 'Messages',
    navPrices: 'Market Prices',
    navAssistant: 'AI Assistant',
    navProfile: 'Profile',
    navBrowseCrops: 'Browse Crops',
    navCommunityFeed: 'District Feed',
    navMyInquiries: 'My Inquiries',
    navConnectedFarmers: 'Connected Farmers',
    communityDashTitle: 'Discover Agricultural Surplus',
    communityDashSub: 'Browse fresh and processing-grade surplus produce directly from farmers.',
    communityFeedTitle: 'District Agricultural Community Feed',
    communityFeedSub:
      'See live crop availability, farmer requirements, barter posts, machinery, and seeds across districts.',
    createCommunityPost: 'Share Post in Community',
    allDistricts: 'All Districts',
    myDistrict: 'My District',
    catAll: 'All Posts',
    catProductAvailable: 'Product Available',
    catProductRequired: 'Product Required',
    catBarterRequest: 'Barter Requests',
    catMachinery: 'Agricultural Machinery',
    catSeedsFertilizers: 'Seeds & Fertilizers',
    addSurplusCrop: 'Add My Surplus Crop',
    findExchangePartners: 'Find Exchange Partners',
    smartMatchesFound: 'Great! A barter match has been found.',
    barterMatchBanner: 'Great! A barter match has been found.',
    connectWithFarmer: 'Connect with Farmer',
    contactFarmer: 'Contact Farmer',
    viewDetails: 'View Details',
    sellSurplusTitle: 'Sell Surplus to Industries',
    cropName: 'Crop Name',
    quantity: 'Available Quantity',
    unit: 'Unit',
    cropPhoto: 'Crop Photograph (optional)',
    cropCondition: 'Crop Condition',
    requiredCrop: 'Crop Required in Exchange',
    requiredQuantity: 'Quantity Required in Exchange',
    cashPreference: 'Additional Cash Preference (optional)',
    expectedPrice: 'Expected Price (₹ per unit, optional)',
    availableDate: 'Harvest / Availability Date',
    notes: 'Short Note (optional)',
    submitListing: 'Publish Crop Listing',
    myListings: 'My Active Listings',
    requestsInbox: 'Barter Exchange Requests & Progress',
    accept: 'Accept',
    reject: 'Reject',
    cancel: 'Cancel Request',
    markCompleted: 'Mark Exchange Completed',
    openChat: 'Message',
    sendRequest: 'Send Request',
    sendInquiry: 'Send Purchase Inquiry',
    notificationsTitle: 'Notifications',
    notificationCenterTitle: 'Notification Center',
    markAllRead: 'Mark All as Read',
    markAsRead: 'Mark as Read',
    deleteNotification: 'Delete',
    noNotifications: 'No notifications in this category yet.',
    notifCatAll: 'All Notifications',
    notifCatBarter: 'Barter Requests',
    notifCatCommunity: 'Community Responses',
    notifCatMessages: 'New Messages',
    notifCatUpdates: 'Exchange Updates',
    messagesTitle: 'Farmer Messages',
    messagesSub: 'Private real-time conversations with connected farmers and buyers.',
    msgFilterAll: 'All Conversations',
    msgFilterRecent: 'Recent Messages',
    msgFilterUnread: 'Unread Messages',
    msgFilterBarter: 'Barter Conversations',
    msgFilterCommunity: 'Community Conversations',
    messagesEmpty: 'No conversations yet. Connect with farmers in your community!',
    messageFarmerBtn: 'Message Farmer',
    replyBtn: 'Reply',
    viewRequestBtn: 'View Request',
    searchPlaceholder: 'Search by crop, product, farmer, district, or village...',
    clearFilters: 'Reset Filters',
    loading: 'Loading...',
    noListingsYet: 'No matching crop listings found yet.',
  },
  kn: {
    brand: 'ARVIKSHA',
    tagline: 'ಕೃಷಿ ಹೆಚ್ಚುವರಿ ಬೆಳೆಗಳನ್ನು ಅವಕಾಶಗಳನ್ನಾಗಿ ಪರಿವರ್ತಿಸುವುದು.',
    welcomeTitle: 'ಅರ್ವಿಕ್ಷಾಗೆ ಸ್ವಾಗತ',
    welcomeSubtitle:
      'ನಿಮ್ಮ ಕಷ್ಟದ ಶ್ರಮ ವ್ಯರ್ಥವಾಗದಿರಲಿ. ಸಂಪರ್ಕಿಸಿ, ವಿನಿಮಯ ಮಾಡಿ ಮತ್ತು ಹೆಚ್ಚುವರಿ ಬೆಳೆಗಳಿಗೆ ಹೊಸ ಉದ್ದೇಶ ನೀಡಿ.',
    farmerBtnTitle: 'ರೈತರು (FARMER)',
    farmerBtnSub: 'ಬೆಳೆಗಳನ್ನು ವಿನಿಮಯ ಮಾಡಿ, ಖರೀದಿದಾರರನ್ನು ಹುಡುಕಿ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಪರಿಶೀಲಿಸಿ.',
    communityBtnTitle: 'ಕೈಗಾರಿಕೆ / ಸಮುದಾಯ (COMMUNITY)',
    communityBtnSub: 'ಹೆಚ್ಚುವರಿ ಬೆಳೆಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ರೈತರೊಂದಿಗೆ ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸಿ.',
    navHowItWorks: 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
    navMarketPrices: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು',
    navKrishiAI: 'ಕೃಷಿ ಸಹಾಯಕ AI',
    backToHome: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    signInTitle: 'ರೈತರ ಖಾತೆ ಪ್ರವೇಶ',
    signInFarmerDesc:
      'Google ಅಥವಾ ನಿಮ್ಮ User ID ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ ಲಾಗಿನ್ ಆಗಿ ಅಥವಾ ಹೊಸ ರೈತರ ಖಾತೆ ತೆರೆಯಿರಿ.',
    signInCommunityDesc:
      'ನಿಮ್ಮ ಕಂಪನಿಯನ್ನು ನೋಂದಾಯಿಸಲು ಮತ್ತು ರೈತರೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಲು Google ಖಾತೆಯೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
    continueWithGoogle: 'Google ಮೂಲಕ ಮುಂದುವರಿಸಿ',
    loginTab: 'ಲಾಗಿನ್ (Login)',
    registerTab: 'ನೋಂದಣಿ (Register)',
    loginWithGoogle: 'Google ಮೂಲಕ ಲಾಗಿನ್',
    loginWithUserId: 'User ID ಮೂಲಕ ಲಾಗಿನ್',
    registerWithUserId: 'User ID ಮೂಲಕ ನೋಂದಣಿ',
    userIdLabel: 'ವಿಶಿಷ್ಟ User ID',
    addressLabel: 'ವಿಳಾಸ (Address)',
    passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
    confirmPasswordLabel: 'ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ',
    loginBtn: 'ಲಾಗಿನ್',
    registerBtn: 'ನೋಂದಾಯಿಸಿ (Register)',
    signOut: 'ಲಾಗ್ ಔಟ್',
    logoutBtn: 'ಲಾಗ್ ಔಟ್',
    logoutConfirmTitle: 'ನೀವು ಖಚಿತವಾಗಿ ಲಾಗ್ ಔಟ್ ಆಗಲು ಬಯಸುವಿರಾ?',
    logoutConfirmDesc:
      'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್, ಬೆಳೆ ಪಟ್ಟಿಗಳು, ಸಮುದಾಯ ಪೋಸ್ಟ್‌ಗಳು ಮತ್ತು ವಿನಿಮಯ ಮಾಹಿತಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಯುತ್ತದೆ.',
    yesLogout: 'ಹೌದು, ಲಾಗ್ ಔಟ್',
    loggedOutBanner: 'ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ಲಾಗ್ ಔಟ್ ಆಗಿದ್ದೀರಿ. ಮತ್ತೆ ಲಾಗಿನ್ ಆಗಿ ಅಥವಾ ಬೇರೆ ಖಾತೆ ಬಳಸಿ.',
    farmerRegTitle: 'ರೈತರ ನೋಂದಣಿ',
    farmerRegSub: 'ಸುತ್ತಮುತ್ತಲಿನ ರೈತರು ಮತ್ತು ಖರೀದಿದಾರರು ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಲು ಸರಳ ವಿವರಗಳನ್ನು ನೀಡಿ.',
    communityRegTitle: 'ಕಂಪನಿ / ಕೈಗಾರಿಕೆ ನೋಂದಣಿ',
    communityRegSub: 'ಹೆಚ್ಚುವರಿ ಬೆಳೆಗಳನ್ನು ಖರೀದಿಸಲು ನಿಮ್ಮ ಆಹಾರ ಸಂಸ್ಕರಣಾ ಘಟಕವನ್ನು ನೋಂದಾಯಿಸಿ.',
    fullName: 'ರೈತರ ಹೆಸರು',
    mobileNumber: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
    state: 'ರಾಜ್ಯ',
    district: 'ಜಿಲ್ಲೆ',
    villageLocality: 'ಗ್ರಾಮ / ಸ್ಥಳ',
    farmingType: 'ಕೃಷಿ ವಿಧಾನ',
    profilePhoto: 'ಪ್ರೊಫೈಲ್ ಫೋಟೋ (ಐಚ್ಛಿಕ)',
    sharePhoneLabel: 'ವಿನಂತಿ ಒಪ್ಪಿಕೊಂಡ ನಂತರ ಸಂಪರ್ಕಿತರಿಗೆ ನನ್ನ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ತೋರಿಸಿ',
    mainCrops: 'ಬೆಳೆಯುವ ಮುಖ್ಯ ಬೆಳೆಗಳು',
    saveProfile: 'ವಿವರಗಳನ್ನು ಉಳಿಸಿ',
    editProfile: 'ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸಿ',
    companyName: 'ಕಂಪನಿ / ಸಂಸ್ಥೆಯ ಹೆಸರು',
    contactPerson: 'ಸಂಪರ್ಕ ವ್ಯಕ್ತಿಯ ಹೆಸರು',
    emailAddress: 'ಇಮೇಲ್ ವಿಳಾಸ',
    industryType: 'ಕೈಗಾರಿಕೆಯ ಪ್ರಕಾರ',
    businessAddress: 'ವ್ಯಾಪಾರದ ವಿಳಾಸ',
    farmerDashTitle: 'ರೈತರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    farmerDashSub: 'ಇಂದು ನಿಮ್ಮ ಬೆಳೆಯೊಂದಿಗೆ ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ ಎಂಬುದನ್ನು ಆರಿಸಿ.',
    featBarterTitle: 'ಬೆಳೆ ವಿನಿಮಯ (Barter)',
    featBarterDesc: 'ನಿಮ್ಮ ಹೆಚ್ಚುವರಿ ಬೆಳೆಗಳನ್ನು ಅಗತ್ಯವಿರುವ ಇತರ ರೈತರೊಂದಿಗೆ ನೇರವಾಗಿ ವಿನಿಮಯ ಮಾಡಿ.',
    featIndustryTitle: 'ಸಮುದಾಯ ಮತ್ತು ಕೈಗಾರಿಕೆ ಮಾರಾಟ',
    featIndustryDesc: 'ಜಿಲ್ಲಾವಾರು ಸಮುದಾಯದಲ್ಲಿ ಪೋಸ್ಟ್ ಮಾಡಿ ಮತ್ತು ಖರೀದಿದಾರರೊಂದಿಗೆ ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸಿ.',
    featPricesTitle: 'ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು',
    featPricesDesc: 'ಪ್ರತಿ ಕ್ವಿಂಟಲ್‌ಗೆ ₹ ನಲ್ಲಿ ಕನಿಷ್ಠ, ಗರಿಷ್ಠ ಮತ್ತು ಮಾದರಿ ಬೆಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    featAiTitle: 'AI ಕೃಷಿ ಸಹಾಯಕ',
    featAiDesc: 'ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಧ್ವನಿ ಅಥವಾ ಟೈಪ್ ಮೂಲಕ ಪ್ರಶ್ನೆ ಕೇಳಿ ಉತ್ತರ ಪಡೆಯಿರಿ.',
    navHome: 'ಮುಖಪುಟ',
    navBarter: 'ವಿನಿಮಯ',
    navCommunity: 'ಸಮುದಾಯ',
    navMessages: 'ಸಂದೇಶಗಳು',
    navPrices: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆ',
    navAssistant: 'AI ಸಹಾಯಕ',
    navProfile: 'ಪ್ರೊಫೈಲ್',
    navBrowseCrops: 'ಬೆಳೆಗಳನ್ನು ನೋಡಿ',
    navCommunityFeed: 'ಜಿಲ್ಲಾ ಸಮುದಾಯ',
    navMyInquiries: 'ನನ್ನ ವಿಚಾರಣೆಗಳು',
    navConnectedFarmers: 'ಸಂಪರ್ಕಿತ ರೈತರು',
    communityDashTitle: 'ಕೃಷಿ ಹೆಚ್ಚುವರಿ ಬೆಳೆಗಳನ್ನು ಹುಡುಕಿ',
    communityDashSub: 'ರೈತರಿಂದ ನೇರವಾಗಿ ತಾಜಾ ಮತ್ತು ಸಂಸ್ಕರಣಾ ಯೋಗ್ಯ ಬೆಳೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ.',
    communityFeedTitle: 'ಜಿಲ್ಲಾವಾರು ಕೃಷಿ ಸಮುದಾಯ ವೇದಿಕೆ',
    communityFeedSub:
      'ವಿವಿಧ ಜಿಲ್ಲೆಗಳ ರೈತರ ಬೆಳೆ ಲಭ್ಯತೆ, ಅಗತ್ಯತೆ, ವಿನಿಮಯ ಮತ್ತು ಕೃಷಿ ಯಂತ್ರೋಪಕರಣಗಳ ಮಾಹಿತಿ ನೋಡಿ.',
    createCommunityPost: 'ಸಮುದಾಯದಲ್ಲಿ ಪೋಸ್ಟ್ ಹಂಚಿಕೊಳ್ಳಿ',
    allDistricts: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು',
    myDistrict: 'ನನ್ನ ಜಿಲ್ಲೆ',
    catAll: 'ಎಲ್ಲಾ ಪೋಸ್ಟ್‌ಗಳು',
    catProductAvailable: 'ಲಭ್ಯವಿರುವ ಬೆಳೆ',
    catProductRequired: 'ಬೇಕಾದ ವಸ್ತು',
    catBarterRequest: 'ವಿನಿಮಯ ವಿನಂತಿ',
    catMachinery: 'ಕೃಷಿ ಯಂತ್ರೋಪಕರಣ',
    catSeedsFertilizers: 'ಬೀಜ ಮತ್ತು ಗೊಬ್ಬರ',
    addSurplusCrop: 'ನನ್ನ ಹೆಚ್ಚುವರಿ ಬೆಳೆ ಸೇರಿಸಿ',
    findExchangePartners: 'ವಿನಿಮಯ ಪಾಲುದಾರರನ್ನು ಹುಡುಕಿ',
    smartMatchesFound: 'ಅದ್ಭುತ! ನಿಮಗಾಗಿ ಬೆಳೆ ವಿನಿಮಯ ಜೋಡಿ ಸಿಕ್ಕಿದೆ.',
    barterMatchBanner: 'ಅದ್ಭುತ! ನಿಮಗಾಗಿ ಬೆಳೆ ವಿನಿಮಯ ಜೋಡಿ ಸಿಕ್ಕಿದೆ.',
    connectWithFarmer: 'ರೈತರೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಿ',
    contactFarmer: 'ರೈತರನ್ನು ಸಂಪರ್ಕಿಸಿ',
    viewDetails: 'ವಿವರ ನೋಡಿ',
    sellSurplusTitle: 'ಕೈಗಾರಿಕೆಗಳಿಗೆ ಹೆಚ್ಚುವರಿ ಬೆಳೆ ಮಾರಾಟ ಮಾಡಿ',
    cropName: 'ಬೆಳೆಯ ಹೆಸರು',
    quantity: 'ಲಭ್ಯವಿರುವ ಪ್ರಮಾಣ',
    unit: 'ಘಟಕ',
    cropPhoto: 'ಬೆಳೆಯ ಫೋಟೋ (ಐಚ್ಛಿಕ)',
    cropCondition: 'ಬೆಳೆಯ ಸ್ಥಿತಿ',
    requiredCrop: 'ವಿನಿಮಯದಲ್ಲಿ ಬೇಕಾದ ಬೆಳೆ',
    requiredQuantity: 'ವಿನಿಮಯದಲ್ಲಿ ಬೇಕಾದ ಪ್ರಮಾಣ',
    cashPreference: 'ಹೆಚ್ಚುವರಿ ಹಣದ ಆದ್ಯತೆ (ಐಚ್ಛಿಕ)',
    expectedPrice: 'ನಿರೀಕ್ಷಿತ ಬೆಲೆ (₹, ಐಚ್ಛಿಕ)',
    availableDate: 'ಲಭ್ಯವಾಗುವ ದಿನಾಂಕ',
    notes: 'ಸಣ್ಣ ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)',
    submitListing: 'ಬೆಳೆ ಪಟ್ಟಿ ಪ್ರಕಟಿಸಿ',
    myListings: 'ನನ್ನ ಸಕ್ರಿಯ ಪಟ್ಟಿಗಳು',
    requestsInbox: 'ವಿನಿಮಯ ವಿನಂತಿಗಳು ಮತ್ತು ಪ್ರಗತಿ',
    accept: 'ಒಪ್ಪಿಕೊಳ್ಳಿ',
    reject: 'ತಿರಸ್ಕರಿಸಿ',
    cancel: 'ವಿನಂತಿ ರದ್ದುಗೊಳಿಸಿ',
    markCompleted: 'ವಿನಿಮಯ ಪೂರ್ಣಗೊಂಡಿದೆ',
    openChat: 'ಸಂದೇಶ ಕಳುಹಿಸಿ',
    sendRequest: 'ವಿನಂತಿ ಕಳುಹಿಸಿ',
    sendInquiry: 'ಖರೀದಿ ವಿಚಾರಣೆ ಕಳುಹಿಸಿ',
    notificationsTitle: 'ಸೂಚನೆಗಳು (Notifications)',
    notificationCenterTitle: 'ಸೂಚನೆ ಕೇಂದ್ರ (Notification Center)',
    markAllRead: 'ಎಲ್ಲಾ ಓದಿದ್ದೇನೆ',
    markAsRead: 'ಓದಿದ್ದೇನೆ',
    deleteNotification: 'ಅಳಿಸಿ',
    noNotifications: 'ಈ ವಿಭಾಗದಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಸೂಚನೆಗಳಿಲ್ಲ.',
    notifCatAll: 'ಎಲ್ಲಾ ಸೂಚನೆಗಳು',
    notifCatBarter: 'ವಿನಿಮಯ ವಿನಂತಿಗಳು',
    notifCatCommunity: 'ಸಮುದಾಯ ಪ್ರತಿಕ್ರಿಯೆಗಳು',
    notifCatMessages: 'ಹೊಸ ಸಂದೇಶಗಳು',
    notifCatUpdates: 'ವಿನಿಮಯ ನವೀಕರಣಗಳು',
    messagesTitle: 'ರೈತರ ಸಂದೇಶಗಳು',
    messagesSub: 'ಸಂಪರ್ಕಿತ ರೈತರು ಮತ್ತು ಖರೀದಿದಾರರೊಂದಿಗೆ ನೇರ ಖಾಸಗಿ ಸಂಭಾಷಣೆಗಳು.',
    msgFilterAll: 'ಎಲ್ಲಾ ಸಂಭಾಷಣೆಗಳು',
    msgFilterRecent: 'ಇತ್ತೀಚಿನ ಸಂದೇಶಗಳು',
    msgFilterUnread: 'ಓದದ ಸಂದೇಶಗಳು',
    msgFilterBarter: 'ವಿನಿಮಯ ಸಂಭಾಷಣೆಗಳು',
    msgFilterCommunity: 'ಸಮುದಾಯ ಸಂಭಾಷಣೆಗಳು',
    messagesEmpty: 'ಇನ್ನೂ ಯಾವುದೇ ಸಂಭಾಷಣೆಗಳಿಲ್ಲ. ನಿಮ್ಮ ಸಮುದಾಯದ ರೈತರೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಿ!',
    messageFarmerBtn: 'ರೈತರಿಗೆ ಸಂದೇಶ ಕಳುಹಿಸಿ',
    replyBtn: 'ಉತ್ತರಿಸಿ',
    viewRequestBtn: 'ವಿನಂತಿ ನೋಡಿ',
    searchPlaceholder: 'ಬೆಳೆ, ರೈತರ ಹೆಸರು, ಜಿಲ್ಲೆ ಅಥವಾ ಗ್ರಾಮದಿಂದ ಹುಡುಕಿ...',
    clearFilters: 'ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ',
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    noListingsYet: 'ಇನ್ನೂ ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಯ ಬೆಳೆ ಪಟ್ಟಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',
  },
};
