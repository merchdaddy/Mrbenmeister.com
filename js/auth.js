/* ═══════════════════════════════════════════════
   GOLD LABEL CLUB — AUTH MODULE
   Portal access is gated by a real Supabase session.
   sessionStorage is a UI cache written only after getUser() succeeds.
   ═══════════════════════════════════════════════ */

const GLC_AUTH = {
  _client: null,
  _user: null,
  _session: null,

  client() {
    if (this._client) return this._client;
    if (typeof supabase === 'undefined' || typeof SUPABASE_URL === 'undefined') {
      throw new Error('Supabase client is not loaded');
    }
    this._client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return this._client;
  },

  isAdminUser(sbUser) {
    return sbUser?.app_metadata?.role === 'admin';
  },

  buildBridgeUser(sbUser, profile) {
    const meta = sbUser.user_metadata || {};
    const first = profile?.first_name || meta.first_name || '';
    const last = profile?.last_name || meta.last_name || '';
    const name = (profile?.display_name || [first, last].join(' ').trim() || sbUser.email);
    const firstName = first || String(name).split(' ')[0] || sbUser.email.split('@')[0];
    const joined = profile?.joined_at
      ? new Date(profile.joined_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Member';
    const avatar = profile?.avatar_url
      || ('https://ui-avatars.com/api/?name=' + encodeURIComponent(name) + '&background=1a1714&color=c9a84c&bold=true');

    return {
      id: sbUser.id,
      email: sbUser.email,
      role: this.isAdminUser(sbUser) ? 'admin' : 'member',
      firstName,
      name,
      city: profile?.city || '',
      avatar,
      memberSince: joined
    };
  },

  isLoggedIn() {
    return !!this._user;
  },

  currentUser() {
    return this._user;
  },

  isAdmin() {
    return this._user?.role === 'admin';
  },

  async getVerifiedUser() {
    const sb = this.client();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    const { data: { user }, error } = await sb.auth.getUser();
    if (error || !user) return null;
    this._session = session;
    return user;
  },

  async hydrate(sbUser) {
    let profile = null;
    try {
      const { data } = await this.client()
        .from('profiles')
        .select('first_name, last_name, display_name, city, avatar_url, joined_at, approved')
        .eq('id', sbUser.id)
        .maybeSingle();
      profile = data || null;
    } catch (e) {
      profile = null;
    }
    const bridge = this.buildBridgeUser(sbUser, profile);
    this._user = bridge;
    sessionStorage.setItem('glc_session', JSON.stringify(bridge));
    return bridge;
  },

  async login(email, password) {
    const { data, error } = await this.client().auth.signInWithPassword({ email, password });
    if (error || !data?.session) {
      return { user: null, error: error?.message || 'Invalid credentials' };
    }
    const user = await this.hydrate(data.user);
    return { user, error: null };
  },

  async logout() {
    sessionStorage.removeItem('glc_session');
    this._user = null;
    this._session = null;
    try {
      await this.client().auth.signOut();
    } catch (e) { /* still leave the portal */ }
    window.location.href = '/portal/login.html';
  },

  async requireAuth(redirectTo = '/portal/login.html') {
    const sbUser = await this.getVerifiedUser();
    if (!sbUser) {
      sessionStorage.removeItem('glc_session');
      this._user = null;
      window.location.replace(redirectTo);
      return null;
    }
    return this.hydrate(sbUser);
  },

  async requireAdmin() {
    const user = await this.requireAuth('/portal/login.html');
    if (!user) return null;
    if (user.role !== 'admin') {
      window.location.replace('/portal/dashboard.html');
      return null;
    }
    return user;
  },

  async guard() {
    return this.requireAuth();
  }
};
