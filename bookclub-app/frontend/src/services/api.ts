import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { ApiResponse, Book, BookListResponse, User, UploadUrlResponse, ProfileUpdateData, BookMetadata, BookClub, BookClubListResponse, ExtractedMetadata, DMConversation, DMConversationList, DMMessage, DMMessageList, LostFoundItem, LostFoundListResponse, LostFoundStatus, LostFoundItemType, ClubEvent, AgeGroup } from '../types';
import { config } from '../config';
import { getCookie, setCookie, getBaseDomain } from '../utils/cookies';

class ApiService {
  private api: AxiosInstance;
  private baseURL: string;
  private onSessionExpired?: () => void;
  private refreshPromise: Promise<boolean> | null = null;

  constructor() {
    this.baseURL = config.apiBaseUrl;
    this.api = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.api.interceptors.request.use((config) => {
      // Use ID Token for API Gateway Cognito Authorizers.
      // Fall back to Access Token if ID token is missing.
      let idToken = localStorage.getItem('idToken');
      let accessToken = localStorage.getItem('accessToken');
      
      // Fallback to cookies for subdomain support
      if (!idToken) idToken = getCookie('idToken');
      if (!accessToken) accessToken = getCookie('accessToken');
      
      const token = idToken || accessToken;
      
      if (token) {
        // Most API Gateway configurations (including custom authorizers or certain 
        // Cognito setups) expect the 'Bearer ' prefix.
        config.headers.Authorization = `Bearer ${token}`;
      }
      
      // Also send Access Token in a separate header for backend Cognito API calls
      if (accessToken) {
        config.headers['X-Access-Token'] = accessToken;
      }
      return config;
    });

    // Add response interceptor to handle errors and detect auth failures
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // Determine if this is a true authentication failure (API Gateway/Cognito) vs an application-level permission error
        const isAppError = error.response?.data && 'success' in error.response.data;
        const isAuthError = (error.response?.status === 401 || error.response?.status === 403) && !isAppError;

        // If the error is an auth failure and we haven't already tried to refresh
        if (
          !config.skipAuth && 
          isAuthError && 
          !originalRequest._retry &&
          localStorage.getItem('refreshToken')
        ) {
          originalRequest._retry = true;

          try {
            const success = await this.refreshToken();
            if (success) {
              // Get the new token from localStorage
              const idToken = localStorage.getItem('idToken') || getCookie('idToken');
              const accessToken = localStorage.getItem('accessToken') || getCookie('accessToken');
              const token = idToken || accessToken;

              if (token) {
                originalRequest.headers.Authorization = `Bearer ${token}`;
                if (accessToken) {
                  originalRequest.headers['X-Access-Token'] = accessToken;
                }
                return this.api(originalRequest);
              }
            }
          } catch (refreshError) {
            // Refresh failed
          }
        }

        // If we reach here, either it's not an auth error, or refresh failed
        if (!config.skipAuth && isAuthError && this.onSessionExpired) {
          this.onSessionExpired();
        }

        // Extract server-provided error message if available
        if (error.response?.data?.error?.message) {
          error.message = error.response.data.error.message;
        } else if (error.response?.data?.message) {
          error.message = error.response.data.message;
        }

        return Promise.reject(error);
      }
    );
  }

  private async refreshToken(): Promise<boolean> {
    // If a refresh is already in progress, return that promise
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      const refreshToken = localStorage.getItem('refreshToken') || getCookie('refreshToken');
      if (!refreshToken) return false;

      try {
        const body = new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: config.cognito.userPoolClientId,
          refresh_token: refreshToken,
        });

        const resp = await fetch(`https://${config.cognito.domain}/oauth2/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });

        if (resp.ok) {
          const tokens = await resp.json();
          const newAccessToken = tokens.access_token;
          const newIdToken = tokens.id_token;

          if (newAccessToken) localStorage.setItem('accessToken', newAccessToken);
          if (newIdToken) localStorage.setItem('idToken', newIdToken);

          // Update cookies too for cross-subdomain support
          const domain = getBaseDomain();
          if (newAccessToken) setCookie('accessToken', newAccessToken, { domain });
          if (newIdToken) setCookie('idToken', newIdToken, { domain });

          return true;
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error('Token refresh failed:', e);
      } finally {
        this.refreshPromise = null;
      }
      return false;
    })();

    return this.refreshPromise;
  }

  // Method to register session expiration callback
  setSessionExpiredHandler(handler: () => void) {
    this.onSessionExpired = handler;
  }

  // Auth methods
  // Commented out local register method - using Google OAuth only
  /*
  async register(userData: {
    email: string;
    name: string;
    password: string;
    bio?: string;
    timezone?: string;
  }): Promise<User> {
    const response: AxiosResponse<ApiResponse<User>> = await this.api.post('/auth/register', userData);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Registration failed');
    }
    return response.data.data!;
  }
  */

  // Commented out local login method - using Google OAuth only  
  /*
  async login(email: string, password: string): Promise<LoginResponse> {
    const response: AxiosResponse<ApiResponse<LoginResponse>> = await this.api.post('/auth/login', {
      email,
      password,
    });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Login failed');
    }
    return response.data.data!;
  }
  */

  async getCurrentUser(): Promise<User> {
    const response: AxiosResponse<ApiResponse<User>> = await this.api.get('/users/me');
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to get user profile');
    }
    return response.data.data!;
  }

  // Notification preferences
  async getNotificationPrefs(): Promise<{ emailOptIn: boolean; prefs: Record<string, boolean> }>{
    const response = await this.api.get('/users/me/notifications');
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to fetch notification preferences');
    }
    return response.data.data as { emailOptIn: boolean; prefs: Record<string, boolean> };
  }

  async updateNotificationPrefs(update: { emailOptIn?: boolean; prefs?: Record<string, boolean> }): Promise<{ emailOptIn: boolean; prefs: Record<string, boolean> }>{
    const response = await this.api.put('/users/me/notifications', update);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to update notification preferences');
    }
    return response.data.data as { emailOptIn: boolean; prefs: Record<string, boolean> };
  }

  async updateProfile(updates: ProfileUpdateData): Promise<User> {
    const response: AxiosResponse<ApiResponse<User>> = await this.api.put('/users/me', updates);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to update profile');
    }
    return response.data.data!;
  }

  // Book methods
  async createBook(bookData: {
    title?: string;
    author?: string;
    description?: string;
    coverImage?: string;
    status?: string;
    isbn?: string;
    publisher?: string;
    enrichWithMetadata?: boolean;
    extractFromImage?: boolean;
    s3Bucket?: string;
    s3Key?: string;
    clubId?: string;
  }): Promise<Book> {
    const response: AxiosResponse<ApiResponse<Book>> = await this.api.post('/books', bookData);
    return response.data.data!;
  }

  async getBooksSummary(): Promise<{ total: number; lent: number; borrowed: number }> {
    const response: AxiosResponse<ApiResponse<{ total: number; lent: number; borrowed: number }>> = await this.api.get('/books/summary');
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to get book summary');
    }
    return response.data.data!;
  }

  async searchBookMetadata(params: {
    isbn?: string;
    title?: string;
    author?: string;
  }): Promise<BookMetadata> {
    const queryParams = new URLSearchParams();
    if (params.isbn) queryParams.append('isbn', params.isbn);
    if (params.title) queryParams.append('title', params.title);
    if (params.author) queryParams.append('author', params.author);

    const response: AxiosResponse<ApiResponse<BookMetadata>> = await this.api.get(
      `/books/metadata?${queryParams.toString()}`
    );
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to search book metadata');
    }
    return response.data.data!;
  }

  async getBook(bookId: string): Promise<Book> {
    const response: AxiosResponse<ApiResponse<Book>> = await this.api.get(`/books/${bookId}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to get book');
    }
    return response.data.data!;
  }

  async listBooks(params?: {
    userId?: string;
    clubId?: string;
    limit?: number;
    nextToken?: string;
    filter?: 'borrowed';
    bare?: boolean;
    search?: string;
  }): Promise<BookListResponse> {
    const queryParams = new URLSearchParams();
    if (params?.userId) queryParams.append('userId', params.userId);
    if (params?.clubId) queryParams.append('clubId', params.clubId);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.nextToken) queryParams.append('nextToken', params.nextToken);
    if (params?.filter) queryParams.append('filter', params.filter);
    if (params?.bare) queryParams.append('bare', '1');
    if (params?.search) queryParams.append('search', params.search);

    const response: AxiosResponse<ApiResponse<BookListResponse>> = await this.api.get(
      `/books?${queryParams.toString()}`
    );
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list books');
    }
    return response.data.data!;
  }

  async listBooksBorrowedByMe(params: {
    userId: string;
    limit?: number;
    nextToken?: string;
  }): Promise<BookListResponse> {
    return this.listBooks({ ...params, filter: 'borrowed' });
  }

  async listBooksByClub(clubId: string, params?: { limit?: number; nextToken?: string }): Promise<BookListResponse> {
    return this.listBooks({ clubId, ...params });
  }

  async listBooksPublic(params?: {
    limit?: number;
    nextToken?: string;
    search?: string;
    ageGroupFine?: string;
    clubId?: string;
    bare?: boolean;
  }): Promise<BookListResponse> {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.nextToken) queryParams.append('nextToken', params.nextToken);
    if (params?.search) queryParams.append('search', params.search);
    if (params?.ageGroupFine) queryParams.append('ageGroupFine', params.ageGroupFine);
    if (params?.clubId) queryParams.append('clubId', params.clubId);
    if (params?.bare) queryParams.append('bare', '1');

    // Create a request without authorization header for public access
    const response: AxiosResponse<ApiResponse<BookListResponse>> = await axios.get(
      `${this.baseURL}/books?${queryParams.toString()}`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list books');
    }
    return response.data.data!;
  }

  async updateBook(bookId: string, updates: Partial<Book>): Promise<Book> {
    const response: AxiosResponse<ApiResponse<Book>> = await this.api.put(`/books/${bookId}`, updates);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to update book');
    }
    return response.data.data!;
  }

  async deleteBook(bookId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<void>> = await this.api.delete(`/books/${bookId}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to delete book');
    }
  }

  // File upload methods
  async generateUploadUrl(fileType: string, fileName?: string, opts: { context?: string; libraryType?: string } = {}): Promise<UploadUrlResponse> {
    const response: AxiosResponse<ApiResponse<UploadUrlResponse>> = await this.api.post('/upload-url', {
      fileType,
      fileName,
      context: opts.context,
      libraryType: opts.libraryType,
    });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to generate upload URL');
    }
    return response.data.data!;
  }

  async uploadFile(uploadUrl: string, file: File, userId?: string | null, contentType?: string): Promise<void> {
    const headers: Record<string, string> = {
      'Content-Type': contentType || file.type || 'application/octet-stream'
    };
    
    await axios.put(uploadUrl, file, {
      headers,
      timeout: 30 * 60 * 1000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });
  }

  // Multipart upload helpers
  async multipartStart(fileType: string, fileName?: string, opts: { context?: string; libraryType?: string } = {}): Promise<{ bucket: string; key: string; uploadId: string; listingId?: string }> {
    const response: AxiosResponse<ApiResponse<{ bucket: string; key: string; uploadId: string; listingId?: string }>> = await this.api.post('/upload/multipart/start', {
      fileType,
      fileName,
      context: opts.context,
      libraryType: opts.libraryType,
    });
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to start multipart upload');
    return response.data.data!;
  }

  async multipartSignPart(params: { key: string; uploadId: string; partNumber: number; contentType?: string }): Promise<{ uploadUrl: string }>{
    const res: AxiosResponse<ApiResponse<{ uploadUrl: string }>> = await this.api.post('/upload/multipart/sign-part', params);
    if (!res.data.success) throw new Error(res.data.error?.message || 'Failed to sign part');
    return res.data.data!;
  }

  async multipartComplete(params: { key: string; uploadId: string; parts: Array<{ ETag: string; PartNumber: number }> }): Promise<{ fileUrl: string; bucket: string; key: string }>{
    const res: AxiosResponse<ApiResponse<{ fileUrl: string; bucket: string; key: string }>> = await this.api.post('/upload/multipart/complete', params);
    if (!res.data.success) throw new Error(res.data.error?.message || 'Failed to complete multipart upload');
    return res.data.data!;
  }

  // High-level uploader: uses multipart for large files
  async uploadAnySize(file: File, opts: { partSize?: number; partConcurrency?: number; multipartThreshold?: number; context?: string; libraryType?: string } = {}): Promise<{ fileUrl: string; bucket?: string; key?: string; listingId?: string }>{
    let fileType = file.type;
    if (!fileType) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'jpg' || ext === 'jpeg') fileType = 'image/jpeg';
      else if (ext === 'png') fileType = 'image/png';
      else if (ext === 'gif') fileType = 'image/gif';
      else if (ext === 'webp') fileType = 'image/webp';
      else if (ext === 'heic') fileType = 'image/heic';
      else if (ext === 'heif') fileType = 'image/heif';
      else fileType = 'image/jpeg'; // Default fallback
    }

    const partSize = Math.max(5 * 1024 * 1024, opts.partSize || 5 * 1024 * 1024); // >=5MB
    const partConcurrency = Math.max(1, opts.partConcurrency || 3); // Reduced concurrency for mobile stability
    const threshold = opts.multipartThreshold ?? 5 * 1024 * 1024;

    if (file.size <= threshold) {
      const { uploadUrl, fileUrl, fileKey, userId, listingId } = await this.generateUploadUrl(fileType, file.name, { context: opts.context, libraryType: opts.libraryType });
      await this.uploadFile(uploadUrl, file, userId, fileType);
      // Try to parse bucket/key from fileUrl
      try {
        const u = new URL(fileUrl);
        const bucket = u.hostname.split('.s3.amazonaws.com')[0];
        const key = u.pathname.replace(/^\//, '');
        return { fileUrl, bucket, key, listingId };
      } catch {
        return { fileUrl, key: fileKey, listingId } as any;
      }
    }

    // Multipart
    const { key, uploadId, listingId } = await this.multipartStart(fileType, file.name, { context: opts.context, libraryType: opts.libraryType });

    const totalParts = Math.ceil(file.size / partSize);
    const partsEtags: Array<{ ETag: string; PartNumber: number }> = new Array(totalParts);

    const queue: number[] = Array.from({ length: totalParts }, (_, i) => i);
    const runPart = async (index: number) => {
      const start = index * partSize;
      const end = Math.min(start + partSize, file.size);
      const blob = file.slice(start, end);
      const partNumber = index + 1;
      const { uploadUrl } = await this.multipartSignPart({ key, uploadId, partNumber, contentType: fileType });
      const putRes = await axios.put(uploadUrl, blob, {
        headers: {
          'Content-Type': null as any,
        },
        timeout: 30 * 60 * 1000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      });
      const rawETag = putRes.headers.etag || putRes.headers.ETag || (putRes.headers as any)['etag'] || '';
      const eTag = rawETag.replace(/"/g, '');
      if (!eTag) {
        throw new Error('ETag missing from S3 upload response. This is usually a CORS issue — ensure the S3 bucket ExposeHeaders includes "ETag".');
      }
      partsEtags[index] = { ETag: eTag, PartNumber: partNumber };
    };

    const workers: Promise<void>[] = [];
    for (let i = 0; i < Math.min(partConcurrency, queue.length); i++) {
      workers.push((async function worker() {
        while (queue.length) {
          const idx = queue.shift();
          if (idx === undefined) break;
          await runPart(idx);
        }
      })());
    }
    await Promise.all(workers);

    const { fileUrl } = await this.multipartComplete({ key, uploadId, parts: partsEtags });
    return { fileUrl, key, listingId };
  }

  // Add method to get pre-extracted metadata with exponential backoff
  async getPreExtractedMetadata(s3Bucket: string, s3Key: string): Promise<ExtractedMetadata | null> {
    const maxAttempts = 6; // e.g., total wait time up to ~7.5s (0.5+1+1.5+2+2.5+3)
    let attempt = 0;
    let delay = 500; // start with 500ms
    
    while (attempt < maxAttempts) {
      try {
        const response: AxiosResponse<ApiResponse<ExtractedMetadata>> = await this.api.get(`/images/metadata?s3Bucket=${encodeURIComponent(s3Bucket)}&s3Key=${encodeURIComponent(s3Key)}`);
        if (response.data.success && response.data.data) {
          return response.data.data;
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn(`Attempt ${attempt + 1}: Pre-extracted metadata not available yet.`, error);
      }
      
      // Wait before next attempt (exponential backoff)
      const currentDelay = delay;
      await new Promise(resolve => setTimeout(resolve, currentDelay));
      attempt++;
      delay = Math.min(delay + 500, 3000); // increase delay, max 3s
    }
    
    // After max attempts, return null
    return null;
  }

  // Image processing methods
  async extractImageMetadata(s3Bucket: string, s3Key: string): Promise<ExtractedMetadata> {
    const response: AxiosResponse<ApiResponse<ExtractedMetadata>> = await this.api.post('/images/extract-metadata', {
      s3Bucket,
      s3Key,
    });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to extract image metadata');
    }
    return response.data.data!;
  }

  // Club methods
  async createClub(clubData: {
    name: string;
    slug?: string;
    description?: string;
    location?: string;
    isPrivate?: boolean;
    memberLimit?: number;
  }): Promise<BookClub> {
    const response: AxiosResponse<ApiResponse<BookClub>> = await this.api.post('/clubs', clubData);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to create club');
    }
    return response.data.data!;
  }

  async getUserClubs(): Promise<BookClubListResponse> {
    const response: AxiosResponse<ApiResponse<BookClubListResponse>> = await this.api.get('/clubs');
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to get clubs');
    }
    return response.data.data!;
  }

  async getClub(clubId: string): Promise<BookClub> {
    const response: AxiosResponse<ApiResponse<BookClub>> = await this.api.get(`/clubs/${clubId}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to get club');
    }
    return response.data.data!;
  }

  async joinClub(inviteCode: string): Promise<BookClub> {
    const response: AxiosResponse<ApiResponse<BookClub>> = await this.api.post('/clubs/join', {
      inviteCode,
    });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to join club');
    }
    return response.data.data!;
  }

  async leaveClub(clubId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<void>> = await this.api.delete(`/clubs/${clubId}/leave`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to leave club');
    }
  }

  async updateClub(clubId: string, updates: Partial<BookClub>): Promise<BookClub> {
    const response: AxiosResponse<ApiResponse<BookClub>> = await this.api.patch(`/clubs/${clubId}`, updates);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to update club');
    }
    return response.data.data!;
  }

  async deleteClub(clubId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<void>> = await this.api.delete(`/clubs/${clubId}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to delete club');
    }
  }

  async requestClubJoin(clubId: string): Promise<{ status: 'pending' | 'active' }> {
    const response: AxiosResponse<ApiResponse<{ status: 'pending' | 'active' }>> = await this.api.post(`/clubs/${clubId}/request`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to request club join');
    }
    // Some handlers may return plain object without ApiResponse
    const data = (response.data && (response.data as any).data) || (response.data as any);
    return (data && data.status) ? data : { status: 'pending' };
  }

  // Browse public clubs
  async browseClubs(params?: { limit?: number; nextToken?: string; search?: string }): Promise<{ items: BookClub[]; nextToken?: string }> {
    const query = new URLSearchParams();
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.nextToken) query.append('nextToken', params.nextToken);
    if (params?.search) query.append('search', params.search);
    const response: AxiosResponse<ApiResponse<{ items: BookClub[]; nextToken?: string }>> = await this.api.get(`/clubs/browse?${query.toString()}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to browse clubs');
    }
    return response.data.data!;
  }

  async resolveClubSlug(slug: string): Promise<BookClub | null> {
    const response: AxiosResponse<ApiResponse<{ club: BookClub | null }>> = await this.api.get(`/clubs/resolve/${slug}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to resolve club');
    }
    return response.data.data?.club || null;
  }

  // Admin - list pending join requests for a club
  async listJoinRequests(clubId: string): Promise<{ items: Array<{ clubId: string; userId: string; status: string; requestedAt?: string; name?: string; email?: string }> }> {
    const response: AxiosResponse<ApiResponse<{ items: Array<{ clubId: string; userId: string; status: string; requestedAt?: string; name?: string; email?: string }> }>> = await this.api.get(`/clubs/${clubId}/requests`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list join requests');
    }
    return response.data.data!;
  }

  // Admin - approve join request
  async approveJoinRequest(clubId: string, userId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<{ approved: boolean }>> = await this.api.post(`/clubs/${clubId}/requests/${userId}/approve`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to approve join request');
    }
  }

  // Admin - reject join request
  async rejectJoinRequest(clubId: string, userId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<{ rejected: boolean }>> = await this.api.post(`/clubs/${clubId}/requests/${userId}/reject`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to reject join request');
    }
  }

  // Email invites
  async inviteClubMembers(clubId: string, emails: string[]): Promise<{ invited: number; invalid: string[]; emails: Array<{ email: string; status: string }> }> {
    const response: AxiosResponse<ApiResponse<{ invited: number; invalid: string[]; emails: any[] }>> = await this.api.post(`/clubs/${clubId}/invites`, { emails });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to invite members');
    }
    return response.data.data!;
  }

  async listClubInvites(clubId: string): Promise<{ items: Array<{ email: string; status: string; createdAt: string; invitedBy: string }> }> {
    const response: AxiosResponse<ApiResponse<{ items: any[] }>> = await this.api.get(`/clubs/${clubId}/invites`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list invites');
    }
    return response.data.data!;
  }

  async revokeClubInvite(clubId: string, email: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<{ revoked: boolean }>> = await this.api.delete(`/clubs/${clubId}/invites/${encodeURIComponent(email)}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to revoke invite');
    }
  }

  // Member Management
  async listMembers(clubId: string): Promise<{ items: Array<{ clubId: string; userId: string; role: 'admin' | 'member'; status: string; joinedAt: string; name?: string; email?: string; profilePicture?: string }> }> {
    const response: AxiosResponse<ApiResponse<{ items: any[] }>> = await this.api.get(`/clubs/${clubId}/members`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list members');
    }
    return response.data.data!;
  }

  async removeMember(clubId: string, userId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<void>> = await this.api.delete(`/clubs/${clubId}/members/${userId}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to remove member');
    }
  }

  async updateMemberRole(clubId: string, userId: string, role: 'admin' | 'member'): Promise<void> {
    const response: AxiosResponse<ApiResponse<void>> = await this.api.patch(`/clubs/${clubId}/members/${userId}/role`, { role });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to update member role');
    }
  }

  // Direct Messaging
  async dmCreateConversation(toUserId: string): Promise<DMConversation> {
    try {
      const response: AxiosResponse<ApiResponse<DMConversation>> = await this.api.post('/dm/conversations', { toUserId });
      if (!response.data.success) {
        throw new Error(response.data.error?.message || 'Failed to create conversation');
      }
      return response.data.data!;
    } catch (error: any) {
      if (error.response?.status === 403) {
        throw new Error(error.response?.data?.error?.message || 'You must share a common club to start a conversation.');
      }
      throw error;
    }
  }

  async dmListConversations(limit = 20): Promise<DMConversationList> {
    const response: AxiosResponse<ApiResponse<DMConversationList>> = await this.api.get(`/dm/conversations?limit=${limit}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list conversations');
    }
    return response.data.data!;
  }

  async dmSendMessage(conversationId: string, toUserId: string, content: string): Promise<DMMessage> {
    const response: AxiosResponse<ApiResponse<DMMessage>> = await this.api.post(`/dm/conversations/${conversationId}/messages`, { toUserId, content });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to send message');
    }
    return response.data.data!;
  }

  async dmListMessages(conversationId: string, limit = 20, nextToken?: string): Promise<DMMessageList> {
    const query = new URLSearchParams();
    query.set('limit', String(limit));
    if (nextToken) query.set('nextToken', nextToken);
    const response: AxiosResponse<ApiResponse<DMMessageList>> = await this.api.get(`/dm/conversations/${conversationId}/messages?${query.toString()}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list messages');
    }
    return response.data.data!;
  }

  async dmMarkRead(conversationId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<{ read: boolean }>> = await this.api.patch(`/dm/conversations/${conversationId}/read`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to mark conversation as read');
    }
  }

  // Public user lookup
  async getUserPublic(userId: string): Promise<Pick<User, 'userId' | 'name' | 'email' | 'profilePicture'>> {
    const response: AxiosResponse<ApiResponse<Pick<User, 'userId' | 'name' | 'email' | 'profilePicture'>>> = await this.api.get(`/users/${userId}`);
    if (!response.data.success || !response.data.data) {
      throw new Error(response.data.error?.message || 'Failed to fetch user');
    }
    return response.data.data;
  }

  async findUserByEmail(email: string): Promise<Pick<User, 'userId' | 'name' | 'email' | 'profilePicture'> | null> {
    const response: AxiosResponse<ApiResponse<Pick<User, 'userId' | 'name' | 'email' | 'profilePicture'>>> = await this.api.get(`/users/query?email=${encodeURIComponent(email)}`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to find user');
    }
    return response.data.data || null;
  }

  // Generic request method for custom endpoints
  async request<T>(endpoint: string, options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: string;
    headers?: Record<string, string>;
  } = {}): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;
    
    const config = {
      method: method.toLowerCase(),
      url: endpoint,
      data: body,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const response = await this.api.request(config);
    
    // Handle direct response (not wrapped in ApiResponse)
    if (response.data && typeof response.data === 'object' && 'transcript' in response.data) {
      return response.data as T;
    }
    
    // Handle wrapped response
    if (response.data?.success !== undefined) {
      if (!response.data.success) {
        throw new Error(response.data.error?.message || 'Request failed');
      }
      return response.data.data as T;
    }
    
    return response.data as T;
  }

  // Community Library methods (toys, tools, events, games — all stored in swap-toys table)
  async listToyListings(params?: {
    limit?: number;
    nextToken?: string;
    userId?: string;
    libraryType?: string;
  }): Promise<import('../types').ToyListingListResponse> {
    const query = new URLSearchParams();
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.nextToken) query.append('nextToken', params.nextToken);
    if (params?.userId) query.append('userId', params.userId);
    if (params?.libraryType) query.append('category', params.libraryType);
    const response = await this.api.get(`/books?${query.toString()}`);
    if (response.data?.success !== undefined) {
      if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to list items');
      const data = response.data.data as import('../types').ToyListingListResponse;
      // Map bookId to listingId for UI compatibility
      data.items = data.items.map(item => ({
        ...item,
        listingId: (item as any).bookId || item.listingId
      }));
      return data;
    }
    const data = response.data as import('../types').ToyListingListResponse;
    data.items = data.items.map(item => ({
      ...item,
      listingId: (item as any).bookId || item.listingId
    }));
    return data;
  }

  async createToyListing(data: {
    title?: string;
    description?: string;
    condition?: string;
    category?: string;
    location?: string;
    wantInReturn?: string;
    libraryType?: string;
    userName?: string;
    coverImage?: string;
    extractFromImage?: boolean;
    s3Bucket?: string;
    s3Key?: string;
    status?: string;
    clubId?: string;
  }): Promise<import('../types').ToyListing> {
    const response = await this.api.post('/books', {
      ...data,
      category: data.libraryType || data.category || 'toy'

    });
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to create item');
    const item = response.data.data as any;
    return { ...item, listingId: item.bookId || item.listingId } as import('../types').ToyListing;
  }

  async getToyListing(listingId: string): Promise<import('../types').ToyListing> {
    const response = await this.api.get(`/books/${listingId}`);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to get item');
    const item = response.data.data as any;
    return { ...item, listingId: item.bookId || item.listingId } as import('../types').ToyListing;
  }

  async updateToyListing(
    listingId: string,
    updates: Partial<import('../types').ToyListing>
  ): Promise<import('../types').ToyListing> {
    const response = await this.api.put(`/books/${listingId}`, updates);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to update item');
    const item = response.data.data as any;
    return { ...item, listingId: item.bookId || item.listingId } as import('../types').ToyListing;
  }

  async deleteToyListing(listingId: string): Promise<void> {
    const response = await this.api.delete(`/books/${listingId}`);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to delete item');
  }

  /**
   * Get a presigned S3 upload URL for a library item image.
   * Also pre-creates a draft ToyListing and returns its listingId for polling.
   */
  async getLibraryUploadUrl(libraryType: string, fileType: string): Promise<{
    uploadUrl: string;
    fileUrl: string;
    fileKey: string;
    listingId: string;
  }> {
    const response = await this.api.post('/upload-url', { context: 'library', libraryType, fileType });
    if (response.data?.success === false) {
      throw new Error(response.data.error?.message || 'Failed to get upload URL');
    }
    const data = response.data?.data ?? response.data;
    return data as { uploadUrl: string; fileUrl: string; fileKey: string; listingId: string };
  }

  /**
   * Upload a file directly to S3 using a presigned PUT URL.
   * Skips auth headers — the presigned URL itself handles auth.
   */
  async uploadToS3(uploadUrl: string, file: File): Promise<void> {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!res.ok) throw new Error(`S3 upload failed: ${res.status} ${res.statusText}`);
  }

  async submitContact(payload: {
    name: string;
    email: string;
    type: 'feedback' | 'feature_request' | 'bug_report' | 'general';
    message: string;
  }): Promise<{ sent: boolean }> {
    const response: AxiosResponse<ApiResponse<{ sent: boolean }>> = await this.api.post('/contact', payload);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to send message');
    }
    return response.data.data!;
  }

  async listLostFound(params: { clubId: string; status?: LostFoundStatus; search?: string; limit?: number; nextToken?: string }): Promise<LostFoundListResponse> {
    const q = new URLSearchParams();
    q.append('clubId', params.clubId);
    if (params.status) q.append('status', params.status);
    if (params.search) q.append('search', params.search);
    if (params.limit) q.append('limit', String(params.limit));
    if (params.nextToken) q.append('nextToken', params.nextToken);
    const response: AxiosResponse<ApiResponse<LostFoundListResponse>> = await this.api.get(`/lost-found?${q.toString()}`);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to list lost & found items');
    return response.data.data!;
  }

  async createLostFoundItem(payload: { clubId: string; title: string; description?: string; itemType?: LostFoundItemType; foundLocation?: string; foundDate?: string; images?: string[] }): Promise<LostFoundItem> {
    const response: AxiosResponse<ApiResponse<LostFoundItem>> = await this.api.post('/lost-found', payload);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to create lost & found item');
    return response.data.data!;
  }

  async getMyLostFoundItems(): Promise<LostFoundListResponse> {
    const response: AxiosResponse<ApiResponse<LostFoundListResponse>> = await this.api.get('/lost-found/mine');
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to get your lost & found items');
    return response.data.data!;
  }

  async getLostFoundItem(lostFoundId: string): Promise<LostFoundItem> {
    const response: AxiosResponse<ApiResponse<LostFoundItem>> = await this.api.get(`/lost-found/${lostFoundId}`);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to get lost & found item');
    return response.data.data!;
  }

  async updateLostFoundItem(lostFoundId: string, patch: { status?: LostFoundStatus; title?: string; description?: string; foundLocation?: string; foundDate?: string; itemType?: LostFoundItemType; images?: string[]; claimedByUserId?: string }): Promise<LostFoundItem> {
    const response: AxiosResponse<ApiResponse<LostFoundItem>> = await this.api.patch(`/lost-found/${lostFoundId}`, patch);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to update item');
    return response.data.data!;
  }

  async deleteLostFoundItem(lostFoundId: string): Promise<void> {
    const response: AxiosResponse<ApiResponse<{ deleted: boolean }>> = await this.api.delete(`/lost-found/${lostFoundId}`);
    if (!response.data.success) throw new Error(response.data.error?.message || 'Failed to delete item');
  }

  // Club Events methods
  async listEvents(clubId: string): Promise<ClubEvent[]> {
    const response: AxiosResponse<ApiResponse<ClubEvent[]>> = await this.api.get(`/clubs/${clubId}/events`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to list club events');
    }
    return response.data.data!;
  }

  async createEvent(clubId: string, eventData: {
    title: string;
    description?: string;
    location?: string;
    ageGroups?: AgeGroup[];
    dateTime: string;
    volunteerTasks?: string[];
    recurrencePattern?: 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly';
    recurrenceEndDate?: string;
  }): Promise<{ events: ClubEvent[]; count: number; parentEventId: string }> {
    const response: AxiosResponse<ApiResponse<{ events: ClubEvent[]; count: number; parentEventId: string }>> = await this.api.post(`/clubs/${clubId}/events`, eventData);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to create club event');
    }
    return response.data.data!;
  }

  async rsvpEvent(clubId: string, eventId: string, status: 'going' | 'interested' | 'not_going'): Promise<ClubEvent> {
    const response: AxiosResponse<ApiResponse<ClubEvent>> = await this.api.post(`/clubs/${clubId}/events/${eventId}/rsvp`, { status });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to RSVP to event');
    }
    return response.data.data!;
  }

  async volunteerEvent(clubId: string, eventId: string, task: string | null): Promise<ClubEvent> {
    const response: AxiosResponse<ApiResponse<ClubEvent>> = await this.api.post(`/clubs/${clubId}/events/${eventId}/volunteer`, { task });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to volunteer for task');
    }
    return response.data.data!;
  }

  async commentEvent(clubId: string, eventId: string, content: string): Promise<ClubEvent> {
    const response: AxiosResponse<ApiResponse<ClubEvent>> = await this.api.post(`/clubs/${clubId}/events/${eventId}/comments`, { content });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to post comment');
    }
    return response.data.data!;
  }

  async downloadEventIcs(clubId: string, eventId: string, suggestedName = 'event'): Promise<void> {
    const response = await this.api.get(`/clubs/${clubId}/events/${eventId}/ics`, {
      responseType: 'blob',
      headers: { Accept: 'text/calendar' },
    });
    const blob = response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: 'text/calendar;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safe = suggestedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'event';
    a.download = `${safe}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }

  async remindEvent(clubId: string, eventId: string): Promise<{ message: string; sentCount: number }> {
    const response: AxiosResponse<ApiResponse<{ message: string; sentCount: number }>> = await this.api.post(`/clubs/${clubId}/events/${eventId}/remind`);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to send event reminder');
    }
    return response.data.data!;
  }

  async updateEvent(clubId: string, eventId: string, updates: Partial<ClubEvent>, updateSeries?: boolean): Promise<ClubEvent | { events: ClubEvent[]; seriesUpdated: boolean; updatedCount: number }> {
    const url = updateSeries 
      ? `/clubs/${clubId}/events/${eventId}?updateSeries=true`
      : `/clubs/${clubId}/events/${eventId}`;
    const response: AxiosResponse<ApiResponse<any>> = await this.api.put(url, updates);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to update club event');
    }
    return response.data.data!;
  }

  async deleteEvent(clubId: string, eventId: string, deleteSeries?: boolean): Promise<{ message: string; seriesDeleted?: boolean }> {
    const url = deleteSeries
      ? `/clubs/${clubId}/events/${eventId}?deleteSeries=true`
      : `/clubs/${clubId}/events/${eventId}`;
    const response: AxiosResponse<ApiResponse<{ message: string; seriesDeleted?: boolean }>> = await this.api.delete(url);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to delete club event');
    }
    return response.data.data!;
  }
}

export const apiService = new ApiService();
