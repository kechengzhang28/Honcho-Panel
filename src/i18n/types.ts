export interface CommonTranslations {
  sidebar: {
    brand: string;
    overview: string;
    peers: string;
    sessions: string;
    conclusions: string;
    settings: string;
  };
  button: {
    back: string;
    save: string;
    cancel: string;
    delete: string;
    create: string;
    send: string;
    test: string;
    view: string;
    previous: string;
    next: string;
    clear: string;
    search: string;
    retry: string;
    reload: string;
    close: string;
    refresh: string;
    copy: string;
    copied: string;
    reset: string;
    viewAll: string;
  };
  table: {
    column: {
      name: string;
      created: string;
      actions: string;
      status: string;
    };
  };
  status: {
    connected: string;
    disconnected: string;
    active: string;
    inactive: string;
    loading: string;
    slow: string;
  };
  empty: {
    filterHint: string;
    noWorkspaces: string;
    workspaceHint: string;
  };
  error: {
    somethingWentWrong: string;
    unexpectedError: string;
    cannotReach: string;
    timeout: string;
    refreshFailed: string;
    copyFailed: string;
    workspaces: string;
    pageNotFound: string;
    invalidLink: string;
  };
  pagination: {
    pageOf: string;
  };
  filter: {
    showingPage: string;
    pageScope: string;
  };
  selection: {
    selected: string;
    selectAll: string;
    selectItem: string;
    clear: string;
    copyIds: string;
    copyContent: string;
    deleteSelected: string;
    deleteProgress: string;
    deleteCount: string;
  };
  actions: {
    viewDetails: string;
    copyId: string;
    copyContent: string;
  };
}

export interface OverviewTranslations {
  title: string;
  workspace: string;
  stats: {
    sessions: string;
    sessionsDesc: string;
    peers: string;
    peersDesc: string;
    workUnits: string;
    workUnitsDesc: string;
    queueLength: string;
    queueLengthDesc: string;
  };
  statsFailed: string;
  queueStatus: string;
  errors: {
    title: string;
    empty: string;
    unavailable: string;
    unlinked: string;
    failed: string;
    retry: string;
    more: string;
    notFound: string;
  };
  queue: {
    total: string;
    completed: string;
    processing: string;
    pending: string;
    failed: string;
    unclassified: string;
    failureHint: string;
  };
  recentSessions: string;
  noSessions: string;
  noSessionsDesc: string;
}

export interface PeersTranslations {
  scope: {
    show: string;
    label: string;
    observer: string;
    description: string;
    metadata: string;
    members: string;
    backfill: string;
    empty: string;
    loadFailed: string;
    statusFailed: string;
    noJob: string;
    pending: string;
    completed: string;
    failed: string;
    copied: string;
  };
  title: string;
  workspace: string;
  search: string;
  noPeers: string;
  noPeersDesc: string;
  noSearchResults: string;
  detail: string;
  id: string;
  notFound: string;
  notFoundDesc: string;
  backToList: string;
  header: {
    sessions: string;
    created: string;
  };
  tabs: {
    representation: string;
    card: string;
    chat: string;
  };
  representation: {
    noRepresentation: string;
    noRepresentationDesc: string;
  };
  card: {
    noCard: string;
    noCardDesc: string;
  };
  chat: {
    user: string;
    assistant: string;
    placeholder: string;
    emptyTitle: string;
    emptyDesc: string;
    reasoningTimeout: string;
    reasoningTimeoutDesc: string;
    thinking: string;
    clear: string;
    reasoning: string;
    reasoningLow: string;
    reasoningMedium: string;
    reasoningHigh: string;
    multilineHint: string;
  };
}

export interface SessionsTranslations {
  title: string;
  workspace: string;
  searchPlaceholder: string;
  noSessions: string;
  noSessionsDesc: string;
  noSearchResults: string;
  view: string;
  backToList: string;
  info: {
    messages: string;
    unknownPeer: string;
  };
  id: string;
  summary: string;
  longSummary: string;
  summaryFailed: string;
  older: string;
  newer: string;
  latest: string;
  range: string;
  noMessages: string;
  noMessagesDesc: string;
  notFound: string;
  notFoundDesc: string;
  deleted: string;
  deleteConfirmTitle: string;
  deleteConfirmDesc: string;
  batchDeleteTitle: string;
  batchDeleteDesc: string;
  batchDeleted: string;
  batchDeletePartial: string;
}

export interface ConclusionsTranslations {
  title: string;
  workspace: string;
  search: string;
  searchPlaceholder: string;
  noConclusions: string;
  noConclusionsDesc: string;
  noSearchResults: string;
  observer: string;
  observed: string;
  session: string;
  filter: {
    allPeers: string;
    sort: string;
    newest: string;
    oldest: string;
  };
  deleted: string;
  deleteConfirmTitle: string;
  deleteConfirmDesc: string;
  batchDeleteTitle: string;
  batchDeleteDesc: string;
  batchDeleted: string;
  batchDeletePartial: string;
}

export interface SettingsTranslations {
  title: string;
  saved: string;
  undo: string;
  saveFailed: string;
  apiTitle: string;
  apiDesc: string;
  apiUrlLabel: string;
  invalidApiUrl: string;
  apiUrlPlaceholder: string;
  testConnection: string;
  connected: string;
  disconnected: string;
  languageTitle: string;
  languageDesc: string;
  aboutTitle: string;
  versionLabel: string;
  licenseLabel: string;
  repositoryLabel: string;
  openGitHub: string;
  openWorkspace: string;
  errorDetail: {
    timeout: string;
    http: string;
    network: string;
    health: string;
  };
}
