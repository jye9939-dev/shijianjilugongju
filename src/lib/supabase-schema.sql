CREATE TABLE IF NOT EXISTS "Tag" (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  color TEXT NOT NULL DEFAULT '#f59e0b',
  "colorIndex" INTEGER NOT NULL DEFAULT 0,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "paraType" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "TimeRecord" (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  "startTime" TEXT NOT NULL,
  "endTime" TEXT,
  "startMinutes" INTEGER NOT NULL,
  "endMinutes" INTEGER,
  title TEXT NOT NULL,
  note TEXT,
  "tagIds" TEXT NOT NULL DEFAULT '[]',
  "isAutoClosed" BOOLEAN NOT NULL DEFAULT FALSE,
  "isSupplement" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "RecordAttachment" (
  id TEXT PRIMARY KEY,
  "recordId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "storedName" TEXT NOT NULL,
  "filePath" TEXT NOT NULL,
  "fileType" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL DEFAULT 0,
  "extractedText" TEXT,
  "syncStatus" TEXT NOT NULL DEFAULT 'pending',
  "syncError" TEXT,
  "kbFileId" TEXT,
  "folderName" TEXT,
  "syncedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "DailyReview" (
  id TEXT PRIMARY KEY,
  date TEXT UNIQUE NOT NULL,
  "aiAutoReview" TEXT,
  "manualReview" TEXT,
  "aiFeedback" TEXT,
  "defaultReviewType" TEXT NOT NULL DEFAULT 'ai',
  "isGenerated" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "UserSetting" (
  id TEXT PRIMARY KEY,
  "syncCode" TEXT UNIQUE,
  theme TEXT NOT NULL DEFAULT 'system',
  language TEXT NOT NULL DEFAULT 'zh-CN',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "KbFolder" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  "parentId" TEXT,
  "paraCategory" TEXT,
  description TEXT,
  icon TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "KbFile" (
  id TEXT PRIMARY KEY,
  title TEXT,
  "fileName" TEXT NOT NULL,
  "fileType" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL DEFAULT 0,
  "filePath" TEXT NOT NULL,
  "extractedText" TEXT,
  "folderId" TEXT,
  "folderName" TEXT,
  "isChecked" BOOLEAN NOT NULL DEFAULT FALSE,
  "aiAnalysis" TEXT,
  metadata TEXT,
  tags TEXT DEFAULT '[]',
  "linkedRecordIds" TEXT DEFAULT '[]',
  "linkedFileIds" TEXT DEFAULT '[]',
  "contentHash" TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "AiProvider" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  "apiKey" TEXT,
  "baseUrl" TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "AiModel" (
  id TEXT PRIMARY KEY,
  "providerId" TEXT NOT NULL,
  "modelId" TEXT NOT NULL,
  "modelName" TEXT NOT NULL,
  vision BOOLEAN NOT NULL DEFAULT FALSE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  "isDefault" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "AiConversation" (
  id TEXT PRIMARY KEY,
  messages TEXT NOT NULL DEFAULT '[]',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "Memory" (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  importance INTEGER NOT NULL DEFAULT 3,
  "sourceDate" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "SystemPrompt" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attachment_record ON "RecordAttachment" ("recordId");
CREATE INDEX IF NOT EXISTS idx_attachment_status ON "RecordAttachment" ("syncStatus");
CREATE INDEX IF NOT EXISTS idx_kbfolder_parent ON "KbFolder" ("parentId");
CREATE INDEX IF NOT EXISTS idx_kbfile_folder ON "KbFile" ("folderId");
CREATE INDEX IF NOT EXISTS idx_kbfile_type ON "KbFile" ("fileType");

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'Tag',
    'TimeRecord',
    'RecordAttachment',
    'DailyReview',
    'UserSetting',
    'KbFolder',
    'KbFile',
    'AiProvider',
    'AiModel',
    'AiConversation',
    'Memory',
    'SystemPrompt'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS "TimeVault public access" ON public.%I', table_name);
    EXECUTE format(
      'CREATE POLICY "TimeVault public access" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)',
      table_name
    );
  END LOOP;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('timevault-files', 'timevault-files', true, 52428800)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 52428800;

DROP POLICY IF EXISTS "TimeVault public read files" ON storage.objects;
CREATE POLICY "TimeVault public read files"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'timevault-files');

DROP POLICY IF EXISTS "TimeVault public upload files" ON storage.objects;
CREATE POLICY "TimeVault public upload files"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'timevault-files');

DROP POLICY IF EXISTS "TimeVault public update files" ON storage.objects;
CREATE POLICY "TimeVault public update files"
ON storage.objects
FOR UPDATE
TO anon, authenticated
USING (bucket_id = 'timevault-files')
WITH CHECK (bucket_id = 'timevault-files');

DROP POLICY IF EXISTS "TimeVault public delete files" ON storage.objects;
CREATE POLICY "TimeVault public delete files"
ON storage.objects
FOR DELETE
TO anon, authenticated
USING (bucket_id = 'timevault-files');
