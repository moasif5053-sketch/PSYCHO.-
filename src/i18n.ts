import type { Language, NoteCategory, NoteStatus } from './types';

export interface UiStrings {
  appName: string;
  tagline: string;
  navAaj: string;
  navNotes: string;
  navAsk: string;
  navSettings: string;
  // Home / Aaj
  goodMorning: string;
  goodAfternoon: string;
  goodEvening: string;
  todayHeroSub: string;
  voiceCta: string;
  typeCta: string;
  overdueTitle: string;
  todayTitle: string;
  pinnedTitle: string;
  upcomingTitle: string;
  noTodayTitle: string;
  noTodaySub: string;
  statOverdue: string;
  statToday: string;
  statPending: string;
  // Categories
  catAll: string;
  catGhar: string;
  catKaam: string;
  catKhareedari: string;
  catZaroori: string;
  // Status
  statusAll: string;
  statusBaaki: string;
  statusHoGaya: string;
  markDone: string;
  markPending: string;
  // Notes List & Search
  searchPlaceholder: string;
  noSearchResults: string;
  noNotesTitle: string;
  noNotesSub: string;
  pinnedLabel: string;
  overdueLabel: string;
  todayBadge: string;
  photosCount: (n: number) => string;
  newNoteBtn: string;
  clearFilters: string;
  // Voice & AI Review
  voiceModalTitle: string;
  voiceListening: string;
  voiceReady: string;
  voiceTapToStart: string;
  voiceStopAndAnalyze: string;
  voiceAnalyzing: string;
  voiceTranscribing: string;
  voiceOrType: string;
  voiceInputPlaceholder: string;
  voiceExample1: string;
  voiceExample2: string;
  voiceExample3: string;
  analyzeBtn: string;
  reviewTitle: string;
  reviewSub: string;
  clarifyHeading: string;
  pickTimeHint: string;
  saveNote: string;
  saving: string;
  reRecord: string;
  cancel: string;
  skipReminder: string;
  // Editor / Detail
  editNoteTitle: string;
  createNoteTitle: string;
  fieldTitle: string;
  fieldTitlePlaceholder: string;
  fieldDescription: string;
  fieldDescPlaceholder: string;
  speakDescBtn: string;
  stopSpeakBtn: string;
  fieldCategory: string;
  fieldReminder: string;
  clearReminder: string;
  fieldPhotos: string;
  takePhoto: string;
  fromGallery: string;
  removePhoto: string;
  pinNote: string;
  unpinNote: string;
  deleteNote: string;
  confirmDeleteTitle: string;
  confirmDeleteSub: string;
  confirmYesDelete: string;
  noteSavedToast: string;
  noteDeletedToast: string;
  photoAddedToast: string;
  // Reminder presets
  presetMorning: string;
  presetAfternoon: string;
  presetEvening: string;
  presetNight: string;
  // Q&A
  askTitle: string;
  askSub: string;
  askPlaceholder: string;
  askSend: string;
  askThinking: string;
  askClear: string;
  askChip1: string;
  askChip2: string;
  askChip3: string;
  askMatchedHeading: string;
  askNotFoundLabel: string;
  // Settings & Security
  settingsTitle: string;
  settingsSub: string;
  langHeading: string;
  langDesc: string;
  notifHeading: string;
  notifDesc: string;
  notifEnableBtn: string;
  notifEnabledText: string;
  notifBlockedText: string;
  notifUnsupportedText: string;
  notifTestBtn: string;
  pinHeading: string;
  pinDesc: string;
  pinEnableBtn: string;
  pinChangeBtn: string;
  pinDisableBtn: string;
  pinEnterNew: string;
  pinConfirmNew: string;
  pinEnterToUnlock: string;
  pinWrong: string;
  pinMismatch: string;
  pinEnabledToast: string;
  pinDisabledToast: string;
  storageHeading: string;
  storageDesc: string;
  backupDownload: string;
  backupRestore: string;
  backupSuccessToast: string;
  restoreSuccessToast: (n: number) => string;
  restoreErrorToast: string;
  lastBackupLabel: string;
  noBackupYet: string;
  // Reminder banner
  reminderAlertHeading: string;
  snooze10: string;
  dismissAlert: string;
}

const HINGLISH: UiStrings = {
  appName: 'Yaad Saathi',
  tagline: 'Bolo, save karo, aaram se yaad rakho',
  navAaj: 'Aaj',
  navNotes: 'Notes',
  navAsk: 'Poochhein',
  navSettings: 'Suraksha',
  goodMorning: 'Subah bakhair',
  goodAfternoon: 'Namaste',
  goodEvening: 'Shubh sandhya',
  todayHeroSub: 'Jo bhi kaam ya baat yaad rakhni hai, bas mic dabakar bol dein.',
  voiceCta: 'Bolkar Note Banayein',
  typeCta: 'Likhkar Note',
  overdueTitle: 'Chhoote hue kaam',
  todayTitle: 'Aaj ke kaam',
  pinnedTitle: 'Zaroori / Pinned',
  upcomingTitle: 'Aane wale reminders',
  noTodayTitle: 'Aaj ke liye sab clear hai',
  noTodaySub: 'Naya kaam ya reminder jodne ke liye upar mic button dabayein.',
  statOverdue: 'Chhoote hue',
  statToday: 'Aaj',
  statPending: 'Kul baaki',
  catAll: 'Sabhi',
  catGhar: 'Ghar',
  catKaam: 'Kaam',
  catKhareedari: 'Khareedari',
  catZaroori: 'Zaroori',
  statusAll: 'Sabhi',
  statusBaaki: 'Baaki',
  statusHoGaya: 'Ho gaya',
  markDone: 'Ho gaya mark karein',
  markPending: 'Baaki karein',
  searchPlaceholder: 'Note, chabi, dawai ya naam khojein...',
  noSearchResults: 'Is khoj ke liye koi note nahi mila.',
  noNotesTitle: 'Abhi koi note save nahi hai',
  noNotesSub: 'Mic button dabakar pehla note bolkar banayein.',
  pinnedLabel: 'Pinned',
  overdueLabel: 'Chhoot gaya',
  todayBadge: 'Aaj',
  photosCount: (n) => (n === 1 ? '1 photo' : `${n} photos`),
  newNoteBtn: 'Naya Note',
  clearFilters: 'Filter hatayein',
  voiceModalTitle: 'Bolkar Note Banayein',
  voiceListening: 'Sun raha hoon... aaram se bolein',
  voiceReady: 'Mic dabakar bolna shuru karein',
  voiceTapToStart: 'Bolna Shuru Karein',
  voiceStopAndAnalyze: 'Rokein aur Note Banayein',
  voiceAnalyzing: 'AI aapki baat se note bana raha hai...',
  voiceTranscribing: 'Awaaz ko shabdon me badal raha hoon...',
  voiceOrType: 'Ya neeche likhkar bhi bana sakte hain:',
  voiceInputPlaceholder: 'Jaise: Kal shaam 5 baje dawai leni hai',
  voiceExample1: 'Kal 5 baje dawai leni hai',
  voiceExample2: 'Chabi neeli almari ke upar rakhi hai',
  voiceExample3: 'Kal subah doodh aur sabzi lani hai',
  analyzeBtn: 'AI se Note Banayein',
  reviewTitle: 'Save karne se pehle check karein',
  reviewSub: 'Aap title, detail, category aur time yahan badal sakte hain.',
  clarifyHeading: 'Reminder ka time saaf nahi hai',
  pickTimeHint: 'Neeche ek time chunein ya khud set karein:',
  saveNote: 'Note Save Karein',
  saving: 'Save ho raha hai...',
  reRecord: 'Dobara Bolein',
  cancel: 'Band Karein',
  skipReminder: 'Bina reminder ke save karein',
  editNoteTitle: 'Note Dekhein aur Badlein',
  createNoteTitle: 'Naya Note Banayein',
  fieldTitle: 'Title',
  fieldTitlePlaceholder: 'Jaise: Dawai leni hai',
  fieldDescription: 'Detail / Description',
  fieldDescPlaceholder: 'Poori baat likhein ya mic se bolein...',
  speakDescBtn: 'Bolkar likhein',
  stopSpeakBtn: 'Bolna rokein',
  fieldCategory: 'Category',
  fieldReminder: 'Reminder Date aur Time',
  clearReminder: 'Reminder hatayein',
  fieldPhotos: 'Photos',
  takePhoto: 'Camera se Photo',
  fromGallery: 'Gallery se Chunein',
  removePhoto: 'Hatayein',
  pinNote: 'Pin karein',
  unpinNote: 'Pin hatayein',
  deleteNote: 'Delete karein',
  confirmDeleteTitle: 'Ye note delete karein?',
  confirmDeleteSub: 'Ye note aur iski photos is device se hamesha ke liye hat jayengi.',
  confirmYesDelete: 'Haan, Delete Karein',
  noteSavedToast: 'Note save ho gaya',
  noteDeletedToast: 'Note delete ho gaya',
  photoAddedToast: 'Photo jud gayi',
  presetMorning: 'Subah 9:00',
  presetAfternoon: 'Dopahar 2:00',
  presetEvening: 'Shaam 5:00',
  presetNight: 'Raat 9:00',
  askTitle: 'Apne Notes se Poochhein',
  askSub: 'AI sirf aapke saved notes se jawab dega — agar note nahi milega to saaf batayega, andaza nahi lagayega.',
  askPlaceholder: 'Jaise: Chabi kahan rakhi thi?',
  askSend: 'Poochhein',
  askThinking: 'Aapke notes dekh raha hoon...',
  askClear: 'Chat saaf karein',
  askChip1: 'Aaj mujhe kya karna hai?',
  askChip2: 'Chabi kahan rakhi thi?',
  askChip3: 'Kaun si dawai leni hai?',
  askMatchedHeading: 'Mile hue notes',
  askNotFoundLabel: 'Note nahi mila',
  settingsTitle: 'Suraksha aur Settings',
  settingsSub: 'Bhasha, notifications, 4-digit PIN lock aur local backup.',
  langHeading: 'App ki Bhasha',
  langDesc: 'Poora app aur AI jawab aapki pasand ki bhasha me milenge.',
  notifHeading: 'Reminder Notifications',
  notifDesc: 'Reminder ka time hone par screen par alert aur sound bajega.',
  notifEnableBtn: 'Notification On Karein',
  notifEnabledText: 'Notifications chalu hain',
  notifBlockedText: 'Browser me notification band hai. Address bar ki settings se allow karein.',
  notifUnsupportedText: 'Is browser me desktop notification supported nahi hai; app ke andar alert dikhega.',
  notifTestBtn: 'Test Alert Dekhein',
  pinHeading: 'App Lock (4-Digit PIN)',
  pinDesc: 'App kholne par 4-digit PIN mangega taaki aapke notes surakshit rahein.',
  pinEnableBtn: 'PIN Lock Lagayein',
  pinChangeBtn: 'PIN Badlein',
  pinDisableBtn: 'PIN Hatayein',
  pinEnterNew: 'Naya 4-digit PIN dalein',
  pinConfirmNew: 'Wahi PIN dobara dalein',
  pinEnterToUnlock: 'Yaad Saathi kholne ke liye PIN dalein',
  pinWrong: 'Galat PIN. Dobara koshish karein.',
  pinMismatch: 'Dono PIN same nahi hain. Dobara try karein.',
  pinEnabledToast: 'App Lock chalu ho gaya',
  pinDisabledToast: 'App Lock band ho gaya',
  storageHeading: 'Offline Storage aur Backup',
  storageDesc: 'Aapke sabhi notes aur photos is device par offline save hain. Cloud setup band hone ke karan aap JSON backup file download aur restore kar sakte hain.',
  backupDownload: 'Backup Download Karein',
  backupRestore: 'Backup Restore Karein',
  backupSuccessToast: 'Backup file download ho gayi',
  restoreSuccessToast: (n) => `${n} notes restore ho gaye`,
  restoreErrorToast: 'Ye sahi backup file nahi lag rahi.',
  lastBackupLabel: 'Aakhiri backup:',
  noBackupYet: 'Abhi backup nahi liya gaya',
  reminderAlertHeading: 'Reminder ka time ho gaya',
  snooze10: '10 min baad',
  dismissAlert: 'Samajh gaya',
};

const HINDI: UiStrings = {
  appName: 'याद साथी',
  tagline: 'बोलो, सेव करो, आराम से याद रखो',
  navAaj: 'आज',
  navNotes: 'नोट्स',
  navAsk: 'पूछें',
  navSettings: 'सुरक्षा',
  goodMorning: 'सुप्रभात',
  goodAfternoon: 'नमस्ते',
  goodEvening: 'शुभ संध्या',
  todayHeroSub: 'जो भी काम या बात याद रखनी है, बस माइक दबाकर बोल दें।',
  voiceCta: 'बोलकर नोट बनाएं',
  typeCta: 'लिखकर नोट',
  overdueTitle: 'छूटे हुए काम',
  todayTitle: 'आज के काम',
  pinnedTitle: 'ज़रूरी / पिन किए गए',
  upcomingTitle: 'आने वाले रिमाइंडर',
  noTodayTitle: 'आज के लिए सब पूरा है',
  noTodaySub: 'नया काम या रिमाइंडर जोड़ने के लिए ऊपर माइक बटन दबाएं।',
  statOverdue: 'छूटे हुए',
  statToday: 'आज',
  statPending: 'कुल बाकी',
  catAll: 'सभी',
  catGhar: 'घर',
  catKaam: 'काम',
  catKhareedari: 'खरीदारी',
  catZaroori: 'ज़रूरी',
  statusAll: 'सभी',
  statusBaaki: 'बाकी',
  statusHoGaya: 'हो गया',
  markDone: 'हो गया मार्क करें',
  markPending: 'बाकी करें',
  searchPlaceholder: 'नोट, चाबी, दवाई या नाम खोजें...',
  noSearchResults: 'इस खोज के लिए कोई नोट नहीं मिला।',
  noNotesTitle: 'अभी कोई नोट सेव नहीं है',
  noNotesSub: 'माइक बटन दबाकर पहला नोट बोलकर बनाएं।',
  pinnedLabel: 'पिन',
  overdueLabel: 'छूट गया',
  todayBadge: 'आज',
  photosCount: (n) => `${n} फोटो`,
  newNoteBtn: 'नया नोट',
  clearFilters: 'फ़िल्टर हटाएं',
  voiceModalTitle: 'बोलकर नोट बनाएं',
  voiceListening: 'सुन रहा हूँ... आराम से बोलें',
  voiceReady: 'माइक दबाकर बोलना शुरू करें',
  voiceTapToStart: 'बोलना शुरू करें',
  voiceStopAndAnalyze: 'रोकें और नोट बनाएं',
  voiceAnalyzing: 'AI आपकी बात से नोट बना रहा है...',
  voiceTranscribing: 'आवाज़ को शब्दों में बदल रहा हूँ...',
  voiceOrType: 'या नीचे लिखकर भी बना सकते हैं:',
  voiceInputPlaceholder: 'जैसे: कल शाम 5 बजे दवाई लेनी है',
  voiceExample1: 'कल 5 बजे दवाई लेनी है',
  voiceExample2: 'चाबी नीली अलमारी के ऊपर रखी है',
  voiceExample3: 'कल सुबह दूध और सब्ज़ी लानी है',
  analyzeBtn: 'AI से नोट बनाएं',
  reviewTitle: 'सेव करने से पहले जांचें',
  reviewSub: 'आप शीर्षक, विवरण, श्रेणी और समय यहाँ बदल सकते हैं।',
  clarifyHeading: 'रिमाइंडर का समय साफ़ नहीं है',
  pickTimeHint: 'नीचे एक समय चुनें या खुद सेट करें:',
  saveNote: 'नोट सेव करें',
  saving: 'सेव हो रहा है...',
  reRecord: 'दोबारा बोलें',
  cancel: 'बंद करें',
  skipReminder: 'बिना रिमाइंडर के सेव करें',
  editNoteTitle: 'नोट देखें और बदलें',
  createNoteTitle: 'नया नोट बनाएं',
  fieldTitle: 'शीर्षक (Title)',
  fieldTitlePlaceholder: 'जैसे: दवाई लेनी है',
  fieldDescription: 'विवरण (Description)',
  fieldDescPlaceholder: 'पूरी बात लिखें या माइक से बोलें...',
  speakDescBtn: 'बोलकर लिखें',
  stopSpeakBtn: 'बोलना रोकें',
  fieldCategory: 'श्रेणी (Category)',
  fieldReminder: 'रिमाइंडर तारीख और समय',
  clearReminder: 'रिमाइंडर हटाएं',
  fieldPhotos: 'फोटो',
  takePhoto: 'कैमरे से फोटो',
  fromGallery: 'गैलरी से चुनें',
  removePhoto: 'हटाएं',
  pinNote: 'पिन करें',
  unpinNote: 'पिन हटाएं',
  deleteNote: 'हटाएं',
  confirmDeleteTitle: 'यह नोट हटा दें?',
  confirmDeleteSub: 'यह नोट और इसकी फोटो इस डिवाइस से हमेशा के लिए हट जाएंगी।',
  confirmYesDelete: 'हाँ, हटाएं',
  noteSavedToast: 'नोट सेव हो गया',
  noteDeletedToast: 'नोट हटा दिया गया',
  photoAddedToast: 'फोटो जुड़ गई',
  presetMorning: 'सुबह 9:00',
  presetAfternoon: 'दोपहर 2:00',
  presetEvening: 'शाम 5:00',
  presetNight: 'रात 9:00',
  askTitle: 'अपने नोट्स से पूछें',
  askSub: 'AI सिर्फ आपके सेव किए गए नोट्स से जवाब देगा — अगर नोट नहीं मिलेगा तो साफ़ बताएगा, अंदाज़ा नहीं लगाएगा।',
  askPlaceholder: 'जैसे: चाबी कहाँ रखी थी?',
  askSend: 'पूछें',
  askThinking: 'आपके नोट्स देख रहा हूँ...',
  askClear: 'चैट साफ़ करें',
  askChip1: 'आज मुझे क्या करना है?',
  askChip2: 'चाबी कहाँ रखी थी?',
  askChip3: 'कौन सी दवाई लेनी है?',
  askMatchedHeading: 'मिले हुए नोट्स',
  askNotFoundLabel: 'नोट नहीं मिला',
  settingsTitle: 'सुरक्षा और सेटिंग्स',
  settingsSub: 'भाषा, नोटिफिकेशन, 4-अंकों का पिन लॉक और लोकल बैकअप।',
  langHeading: 'ऐप की भाषा',
  langDesc: 'पूरा ऐप और AI जवाब आपकी चुनी भाषा में मिलेंगे।',
  notifHeading: 'रिमाइंडर नोटिफिकेशन',
  notifDesc: 'रिमाइंडर का समय होने पर स्क्रीन पर अलर्ट दिखेगा।',
  notifEnableBtn: 'नोटिफिकेशन चालू करें',
  notifEnabledText: 'नोटिफिकेशन चालू हैं',
  notifBlockedText: 'ब्राउज़र में नोटिफिकेशन बंद है। सेटिंग्स से अनुमति दें।',
  notifUnsupportedText: 'इस ब्राउज़र में डेस्कटॉप नोटिफिकेशन उपलब्ध नहीं है; ऐप के अंदर अलर्ट दिखेगा।',
  notifTestBtn: 'टेस्ट अलर्ट देखें',
  pinHeading: 'ऐप लॉक (4-अंकों का PIN)',
  pinDesc: 'ऐप खोलने पर 4-अंकों का पिन मांगेगा ताकि आपके नोट्स सुरक्षित रहें।',
  pinEnableBtn: 'PIN लॉक लगाएं',
  pinChangeBtn: 'PIN बदलें',
  pinDisableBtn: 'PIN हटाएं',
  pinEnterNew: 'नया 4-अंकों का PIN डालें',
  pinConfirmNew: 'वही PIN दोबारा डालें',
  pinEnterToUnlock: 'याद साथी खोलने के लिए PIN डालें',
  pinWrong: 'गलत PIN। दोबारा कोशिश करें।',
  pinMismatch: 'दोनों PIN एक जैसे नहीं हैं।',
  pinEnabledToast: 'ऐप लॉक चालू हो गया',
  pinDisabledToast: 'ऐप लॉक बंद हो गया',
  storageHeading: 'ऑफलाइन स्टोरेज और बैकअप',
  storageDesc: 'आपके सभी नोट्स और फोटो इस डिवाइस पर ऑफलाइन सेव हैं। आप कभी भी बैकअप फ़ाइल डाउनलोड और रीस्टोर कर सकते हैं।',
  backupDownload: 'बैकअप डाउनलोड करें',
  backupRestore: 'बैकअप रीस्टोर करें',
  backupSuccessToast: 'बैकअप फ़ाइल डाउनलोड हो गई',
  restoreSuccessToast: (n) => `${n} नोट्स रीस्टोर हो गए`,
  restoreErrorToast: 'यह सही बैकअप फ़ाइल नहीं है।',
  lastBackupLabel: 'आखिरी बैकअप:',
  noBackupYet: 'अभी बैकअप नहीं लिया गया',
  reminderAlertHeading: 'रिमाइंडर का समय हो गया',
  snooze10: '10 मिनट बाद',
  dismissAlert: 'समझ गया',
};

const ENGLISH: UiStrings = {
  appName: 'Yaad Saathi',
  tagline: 'Speak, save, and remember effortlessly',
  navAaj: 'Today',
  navNotes: 'Notes',
  navAsk: 'Ask AI',
  navSettings: 'Safety',
  goodMorning: 'Good morning',
  goodAfternoon: 'Good afternoon',
  goodEvening: 'Good evening',
  todayHeroSub: 'Tap the big mic and speak anything you want to remember.',
  voiceCta: 'Speak to Create Note',
  typeCta: 'Type a Note',
  overdueTitle: 'Missed tasks',
  todayTitle: 'Today’s tasks',
  pinnedTitle: 'Pinned / Important',
  upcomingTitle: 'Upcoming reminders',
  noTodayTitle: 'All clear for today',
  noTodaySub: 'Tap the microphone button above to add a task or memory.',
  statOverdue: 'Missed',
  statToday: 'Today',
  statPending: 'Pending',
  catAll: 'All',
  catGhar: 'Home',
  catKaam: 'Work',
  catKhareedari: 'Shopping',
  catZaroori: 'Important',
  statusAll: 'All',
  statusBaaki: 'Pending',
  statusHoGaya: 'Done',
  markDone: 'Mark as done',
  markPending: 'Mark pending',
  searchPlaceholder: 'Search notes, keys, medicine, or people...',
  noSearchResults: 'No notes match your search.',
  noNotesTitle: 'No notes saved yet',
  noNotesSub: 'Tap the mic button to speak your first note.',
  pinnedLabel: 'Pinned',
  overdueLabel: 'Missed',
  todayBadge: 'Today',
  photosCount: (n) => (n === 1 ? '1 photo' : `${n} photos`),
  newNoteBtn: 'New Note',
  clearFilters: 'Clear filters',
  voiceModalTitle: 'Voice Note',
  voiceListening: 'Listening... speak naturally',
  voiceReady: 'Tap the mic and start speaking',
  voiceTapToStart: 'Start Speaking',
  voiceStopAndAnalyze: 'Stop & Create Note',
  voiceAnalyzing: 'AI is turning your words into a note...',
  voiceTranscribing: 'Transcribing your voice...',
  voiceOrType: 'Or type directly below:',
  voiceInputPlaceholder: 'Example: Take medicine tomorrow at 5 PM',
  voiceExample1: 'Take medicine tomorrow at 5 PM',
  voiceExample2: 'Keys are kept on top of the blue cupboard',
  voiceExample3: 'Buy milk and vegetables tomorrow morning',
  analyzeBtn: 'Build Note with AI',
  reviewTitle: 'Review before saving',
  reviewSub: 'You can edit the title, details, category, or reminder time below.',
  clarifyHeading: 'Reminder time is unclear',
  pickTimeHint: 'Pick a quick time below or choose your own:',
  saveNote: 'Save Note',
  saving: 'Saving...',
  reRecord: 'Record Again',
  cancel: 'Cancel',
  skipReminder: 'Save without reminder',
  editNoteTitle: 'View & Edit Note',
  createNoteTitle: 'Create New Note',
  fieldTitle: 'Title',
  fieldTitlePlaceholder: 'Example: Take evening medicine',
  fieldDescription: 'Details',
  fieldDescPlaceholder: 'Write more details or tap speak...',
  speakDescBtn: 'Dictate',
  stopSpeakBtn: 'Stop',
  fieldCategory: 'Category',
  fieldReminder: 'Reminder Date & Time',
  clearReminder: 'Remove reminder',
  fieldPhotos: 'Photos',
  takePhoto: 'Take Photo',
  fromGallery: 'Choose from Gallery',
  removePhoto: 'Remove',
  pinNote: 'Pin note',
  unpinNote: 'Unpin',
  deleteNote: 'Delete',
  confirmDeleteTitle: 'Delete this note?',
  confirmDeleteSub: 'This note and its photos will be permanently removed from this device.',
  confirmYesDelete: 'Yes, Delete',
  noteSavedToast: 'Note saved',
  noteDeletedToast: 'Note deleted',
  photoAddedToast: 'Photo attached',
  presetMorning: '9:00 AM',
  presetAfternoon: '2:00 PM',
  presetEvening: '5:00 PM',
  presetNight: '9:00 PM',
  askTitle: 'Ask Your Notes',
  askSub: 'AI answers strictly from your saved notes. If nothing matches, it tells you clearly instead of guessing.',
  askPlaceholder: 'Example: Where did I keep the keys?',
  askSend: 'Ask',
  askThinking: 'Checking your notes...',
  askClear: 'Clear chat',
  askChip1: 'What do I have to do today?',
  askChip2: 'Where did I keep the keys?',
  askChip3: 'Which medicine do I need to take?',
  askMatchedHeading: 'Matching notes',
  askNotFoundLabel: 'Not found in notes',
  settingsTitle: 'Safety & Settings',
  settingsSub: 'Language, notifications, 4-digit PIN lock, and local backup.',
  langHeading: 'App Language',
  langDesc: 'The app and AI replies will match your chosen language.',
  notifHeading: 'Reminder Notifications',
  notifDesc: 'Get an alert on screen when a reminder time arrives.',
  notifEnableBtn: 'Enable Notifications',
  notifEnabledText: 'Notifications are on',
  notifBlockedText: 'Notifications are blocked in your browser. Allow them from browser settings.',
  notifUnsupportedText: 'Browser notifications are not supported here; in-app alerts will still show.',
  notifTestBtn: 'Test Alert',
  pinHeading: 'App Lock (4-Digit PIN)',
  pinDesc: 'Require a 4-digit PIN when opening Yaad Saathi on this device.',
  pinEnableBtn: 'Set Up PIN Lock',
  pinChangeBtn: 'Change PIN',
  pinDisableBtn: 'Remove PIN',
  pinEnterNew: 'Enter a new 4-digit PIN',
  pinConfirmNew: 'Enter the same PIN again',
  pinEnterToUnlock: 'Enter PIN to unlock Yaad Saathi',
  pinWrong: 'Incorrect PIN. Please try again.',
  pinMismatch: 'PINs do not match. Please try again.',
  pinEnabledToast: 'App Lock enabled',
  pinDisabledToast: 'App Lock turned off',
  storageHeading: 'Offline Storage & Backup',
  storageDesc: 'All notes and photos stay saved offline on this device. Download or restore a JSON backup file anytime.',
  backupDownload: 'Download Backup',
  backupRestore: 'Restore Backup',
  backupSuccessToast: 'Backup file downloaded',
  restoreSuccessToast: (n) => `Restored ${n} notes`,
  restoreErrorToast: 'This file is not a valid backup.',
  lastBackupLabel: 'Last backup:',
  noBackupYet: 'No backup taken yet',
  reminderAlertHeading: 'Reminder Due',
  snooze10: 'Snooze 10 min',
  dismissAlert: 'Got it',
};

export function getStrings(language: Language): UiStrings {
  if (language === 'hi') return HINDI;
  if (language === 'en') return ENGLISH;
  return HINGLISH;
}

export function getCategoryLabel(category: NoteCategory, language: Language): string {
  const s = getStrings(language);
  switch (category) {
    case 'ghar':
      return s.catGhar;
    case 'kaam':
      return s.catKaam;
    case 'khareedari':
      return s.catKhareedari;
    case 'zaroori':
      return s.catZaroori;
  }
}

export function getStatusLabel(status: NoteStatus, language: Language): string {
  const s = getStrings(language);
  return status === 'ho_gaya' ? s.statusHoGaya : s.statusBaaki;
}

export function getSpeechLocale(language: Language): string {
  if (language === 'en') return 'en-IN';
  return 'hi-IN';
}
