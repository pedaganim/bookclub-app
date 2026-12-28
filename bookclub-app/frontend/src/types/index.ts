export interface User {
  userId: string;
  email: string;
  name: string;
  bio?: string;
  profilePicture?: string;
  timezone?: string;
  createdAt: string;
  role?: 'superadmin' | 'user';
}

export interface Book {
  bookId: string;
  userId: string;
  title: string;
  author: string;
  description?: string;
  coverImage?: string;
  images?: string[]; // Additional images beyond cover
  status: 'available' | 'borrowed' | 'reading';
  // Extended metadata fields
  isbn10?: string;
  isbn13?: string;
  publishedDate?: string;
  pageCount?: number;
  categories?: string[];
  language?: string;
  publisher?: string;
  metadataSource?: string;
  // Event-driven enrichment fields (optional)
  textractExtractedText?: string;
  clean_description?: string;
  google_metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  // User name from users table
  userName?: string;
  // lending fields
  lentToUserId?: string;
  lentToUserName?: string;
  // Optional club context for the book (if applicable)
  clubId?: string;
  clubName?: string;
  clubIsPrivate?: boolean;
  category?: 'book' | 'toy' | 'tool' | 'game' | 'other';
  ageRange?: string;
}

export interface BookMetadata {
  title?: string;
  authors?: string[];
  description?: string;
  publishedDate?: string;
  pageCount?: number;
  categories?: string[];
  language?: string;
  isbn10?: string;
  isbn13?: string;
  thumbnail?: string;
  smallThumbnail?: string;
  publisher?: string;
  source?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expiresIn: number;
}

// Commented out LoginResponse type - using Google OAuth only
/*
export interface LoginResponse {
  user: User;
  tokens: AuthTokens;
}
*/

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    errors?: Record<string, string>;
  };
}

export interface BookListResponse {
  items: Book[];
  nextToken?: string;
}

export interface UploadUrlResponse {
  uploadUrl: string;
  fileUrl: string;
  fileKey: string;
  userId?: string;
  listingId?: string;
}

export interface ProfileUpdateData {
  name?: string;
  bio?: string;
  profilePicture?: string;
  timezone?: string;
}

export interface BookClub {
  clubId: string;
  name: string;
  slug: string;
  description?: string;
  location: string;
  createdBy: string;
  inviteCode: string;
  isPrivate: boolean;
  memberLimit?: number;
  memberCount?: number;
  createdAt: string;
  updatedAt: string;
  // Added when user is a member
  userRole?: 'admin' | 'member';
  joinedAt?: string;
  userStatus?: 'active' | 'pending';
  isMember?: boolean;
}

export interface BookClubMember {
  clubId: string;
  userId: string;
  role: 'admin' | 'member';
  joinedAt: string;
}

export interface BookClubListResponse {
  items: BookClub[];
  count: number;
}

export interface ExtractedMetadata {
  metadata: {
    title?: string;
    author?: string;
    isbn?: string;
    description?: string;
  };
  extractedText?: string;
  confidence?: number;
}

export interface S3UrlComponents {
  bucket: string;
  key: string;
}

// Direct Messaging types
export interface DMConversation {
  conversationId: string;
  userAId: string;
  userBId: string;
  lastMessageAt?: string;
  lastMessageSnippet?: string;
  unreadCountForUserA?: number;
  unreadCountForUserB?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DMMessage {
  conversationId: string;
  messageId: string;
  fromUserId: string;
  toUserId: string;
  content: string;
  createdAt: string;
}

export interface DMConversationList {
  items: DMConversation[];
}

export interface DMMessageList {
  items: DMMessage[];
  nextToken?: string;
}

// Swap Toys types
export interface ToyListing {
  listingId: string;
  userId: string;
  title: string;
  description?: string;
  condition: 'new' | 'like_new' | 'good' | 'fair';
  category?: string;
  images?: string[];
  status: 'available' | 'swapped' | 'draft' | 'pending_review';
  location?: string;
  wantInReturn?: string;
  createdAt: string;
  updatedAt: string;
  // enriched
  userName?: string;
  libraryType?: string;
}

export interface ToyListingListResponse {
  items: ToyListing[];
  nextToken?: string;
}

export type LibraryItem = Book | ToyListing;

export type LostFoundStatus = 'available' | 'given_back' | 'disposed' | 'lent';
export type LostFoundItemType = 'book' | 'toy' | 'tool' | 'game' | 'other' | 'unknown';

export interface LostFoundItem {
  lostFoundId: string;
  clubId: string;
  userId: string;
  title: string;
  description?: string;
  itemType: LostFoundItemType;
  status: LostFoundStatus;
  foundLocation?: string;
  foundDate?: string;
  images?: string[];
  claimedByUserId?: string | null;
  createdAt: string;
  updatedAt: string;
  postedByName?: string | null;
  isOwner?: boolean;
}

export interface LostFoundListResponse {
  items: LostFoundItem[];
  nextToken?: string | null;
  count: number;
}

export interface ClubEvent {
  eventId: string;
  clubId: string;
  title: string;
  description?: string;
  location?: string;
  ageGroups?: AgeGroup[];
  dateTime: string;
  createdBy: string;
  creatorName: string;
  /** Actual running organisation (separate from the importing user). */
  organizerName?: string;
  /** Official external booking or details URL. */
  externalUrl?: string;
  /** True when the activity is run by an external organisation rather than a TownWink member. */
  isExternal?: boolean;
  volunteerTasks: string[];
  volunteers: Record<string, { name: string; task: string; signedUpAt: string }>;
  organizers?: Record<string, { name: string; nominatedAt: string }>;
  rsvps: Record<string, { name: string; status: 'going' | 'interested' | 'not_going'; updatedAt: string }>;
  discussions: Array<{ commentId: string; userId: string; name: string; content: string; createdAt: string }>;
  // Recurrence fields
  parentEventId?: string;
  recurrencePattern?: 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly';
  recurrenceEndDate?: string;
  isRecurringInstance?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AgeGroup = 'all-ages' | 'under-5' | 'kids' | 'teens' | 'adults' | 'seniors';

export type RecurrencePattern = 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly';

