import { create } from "zustand";
import { format, parseISO, subDays, startOfDay, endOfDay } from "date-fns";
import { zhCN } from "date-fns/locale";

export type ViewType = "today" | "calendar" | "trends" | "knowledge" | "tags" | "settings";

interface TimeRecordData {
  id?: string;
  date: string;
  startTime: string;
  endTime?: string;
  startMinutes: number;
  endMinutes?: number;
  title: string;
  note?: string;
  tagIds: string[];
  isSupplement?: boolean;
  attachments?: AttachmentData[];
}

interface AttachmentData {
  id: string;
  recordId: string;
  fileName: string;
  storedName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  extractedText?: string;
  syncStatus: string;
  syncError?: string;
  kbFileId?: string;
  folderName?: string;
}

interface AppState {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;

  selectedDate: string;
  setSelectedDate: (date: string) => void;

  tags: Array<{ id: string; name: string; color: string; colorIndex: number; paraType?: string }>;
  setTags: (tags: AppState["tags"]) => void;

  records: TimeRecordData[];
  setRecords: (records: TimeRecordData[]) => void;

  attachments: AttachmentData[];
  setAttachments: (attachments: AttachmentData[]) => void;

  timerActive: boolean;
  timerSeconds: number;
  timerTagIds: string[];
  timerTitle: string;
  setTimerActive: (active: boolean) => void;
  setTimerSeconds: (seconds: number) => void;
  setTimerTagIds: (tagIds: string[]) => void;
  setTimerTitle: (title: string) => void;

  aiChatOpen: boolean;
  aiMessages: Array<{ role: string; content: string; toolCalls?: any[] }>;
  setAiChatOpen: (open: boolean) => void;
  setAiMessages: (messages: AppState["aiMessages"]) => void;
  addAiMessage: (message: AppState["aiMessages"][0]) => void;
  clearAiMessages: () => void;

  theme: "light" | "dark" | "system";
  setTheme: (theme: "light" | "dark" | "system") => void;

  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;

  todayStats: {
    totalHours: number;
    recordCount: number;
    tagCount: number;
    tagDistribution: Array<{ name: string; color: string; minutes: number }>;
  };
  setTodayStats: (stats: AppState["todayStats"]) => void;

  editingRecord: TimeRecordData | null;
  setEditingRecord: (record: TimeRecordData | null) => void;
  editPanelOpen: boolean;
  setEditPanelOpen: (open: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  currentView: "today",
  setCurrentView: (view) => set({ currentView: view }),

  selectedDate: format(new Date(), "yyyy-MM-dd"),
  setSelectedDate: (date) => set({ selectedDate: date }),

  tags: [],
  setTags: (tags) => set({ tags }),

  records: [],
  setRecords: (records) => set({ records }),

  attachments: [],
  setAttachments: (attachments) => set({ attachments }),

  timerActive: false,
  timerSeconds: 0,
  timerTagIds: [],
  timerTitle: "",
  setTimerActive: (active) => set({ timerActive: active }),
  setTimerSeconds: (seconds) => set({ timerSeconds: seconds }),
  setTimerTagIds: (tagIds) => set({ timerTagIds: tagIds }),
  setTimerTitle: (title) => set({ timerTitle: title }),

  aiChatOpen: false,
  aiMessages: [],
  setAiChatOpen: (open) => set({ aiChatOpen: open }),
  setAiMessages: (messages) => set({ aiMessages: messages }),
  addAiMessage: (message) =>
    set((state) => ({ aiMessages: [...state.aiMessages, message] })),
  clearAiMessages: () => set({ aiMessages: [] }),

  theme: "system",
  setTheme: (theme) => set({ theme }),

  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  todayStats: {
    totalHours: 0,
    recordCount: 0,
    tagCount: 0,
    tagDistribution: [],
  },
  setTodayStats: (stats) => set({ todayStats: stats }),

  editingRecord: null,
  setEditingRecord: (record) => set({ editingRecord: record }),
  editPanelOpen: false,
  setEditPanelOpen: (open) => set({ editPanelOpen: open }),
}));
