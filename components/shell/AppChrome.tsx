'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { CURRICULUM_MODULES, ModuleId } from '@/lib/curriculum-data';
import {
  StudyProgressProvider,
  useStudyProgress,
} from '@/lib/study-progress-context';
import TopBar from '@/components/shell/TopBar';
import PdfViewerModal from '@/components/PdfViewerModal';
import InteractiveScratchpad from '@/components/InteractiveScratchpad';
import AIAssistantDrawer from '@/components/AIAssistantDrawer';
import FormulaSheetModal from '@/components/overlays/FormulaSheetModal';
import ExamModal, { type ExamModalTab } from '@/components/overlays/ExamModal';
import BackupModal from '@/components/overlays/BackupModal';
import PWARegister from '@/components/pwa/PWARegister';
import OfflineIndicator from '@/components/pwa/OfflineIndicator';

interface LessonContextHint {
  subtopicId?: string;
  subtopicTitle: string;
}

interface AssistantContextValue {
  openAssistant: (prompt?: string, lessonHint?: LessonContextHint) => void;
}

interface CourseToolsContextValue {
  openFormulas: () => void;
  openExam: (tab?: ExamModalTab) => void;
  openBackup: () => void;
  openPdf: () => void;
  toggleScratchpad: () => void;
}

const AssistantContext = createContext<AssistantContextValue | null>(null);
const CourseToolsContext = createContext<CourseToolsContextValue | null>(null);

/** Open the AI assistant drawer, optionally prefilled with a prompt. */
export function useAssistant(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error('useAssistant must be used inside <AppChrome>');
  }
  return ctx;
}

/** Open the course-wide tools (formula bank, exam, requirements, PDF, scratchpad). */
export function useCourseTools(): CourseToolsContextValue {
  const ctx = useContext(CourseToolsContext);
  if (!ctx) {
    throw new Error('useCourseTools must be used inside <AppChrome>');
  }
  return ctx;
}

interface AppChromeProps {
  /** Id of the module the current route shows; undefined on the course map */
  moduleId?: ModuleId;
  children: React.ReactNode;
}

/**
 * Application chrome shared by every route: top bar, global overlays
 * (formula bank, exam, requirements, PDF, scratchpad, AI assistant) and
 * the persisted progress provider. Each page renders its content as
 * children; overlay state is per-route by design (navigation resets it),
 * while study progress persists through storage sync.
 */
export default function AppChrome({ moduleId, children }: AppChromeProps) {
  const activeModule = useMemo(() => {
    if (!moduleId) return undefined;
    return (
      CURRICULUM_MODULES.find((m) => m.id === moduleId) ||
      CURRICULUM_MODULES[0]
    );
  }, [moduleId]);

  return (
    <ActiveModuleContext.Provider value={activeModule}>
      <StudyProgressProvider>
        <ChromeOverlayProvider>{children}</ChromeOverlayProvider>
      </StudyProgressProvider>
    </ActiveModuleContext.Provider>
  );
}

const ActiveModuleContext = createContext<
  (typeof CURRICULUM_MODULES)[number] | undefined
>(undefined);

function ChromeOverlayProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // /assistant IS the assistant page: the drawer would duplicate the
  // session UI and write to the same session store concurrently.
  const isFullAssistantView = pathname === '/assistant';
  const [aiInitialTab, setAiInitialTab] = useState<'chat' | 'settings'>('chat');
  const [aiDraftPrompt, setAiDraftPrompt] = useState('');
  const [aiLessonHint, setAiLessonHint] = useState<
    LessonContextHint | undefined
  >(undefined);
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [isFormulaModalOpen, setIsFormulaModalOpen] = useState(false);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [examInitialTab, setExamInitialTab] = useState<ExamModalTab>('practice');
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);

  // Direct-send channel: the drawer registers its send engine here, so
  // openAssistant(prompt) callers (exam bank, examples, lessons) get an
  // immediate answer instead of a prefilled composer.
  const assistantSendRef = useRef<((prompt: string) => void) | null>(null);
  const registerAssistantSend = useCallback(
    (send: ((prompt: string) => void) | null) => {
      assistantSendRef.current = send;
    },
    []
  );

  const openAssistant = (prompt?: string, lessonHint?: LessonContextHint) => {
    setAiDraftPrompt(prompt ?? '');
    setAiLessonHint(lessonHint);
    setAiInitialTab('chat');
    setIsAIAssistantOpen(true);
    if (prompt) {
      assistantSendRef.current?.(prompt);
    }
  };

  const assistantValue = useMemo<AssistantContextValue>(
    () => ({ openAssistant }),
    []
  );

  const courseToolsValue = useMemo<CourseToolsContextValue>(
    () => ({
      openFormulas: () => setIsFormulaModalOpen(true),
      openExam: (tab: ExamModalTab = 'practice') => {
        setExamInitialTab(tab);
        setIsExamModalOpen(true);
      },
      openBackup: () => setIsBackupModalOpen(true),
      openPdf: () => setIsPdfOpen(true),
      toggleScratchpad: () => setIsScratchpadOpen((prev) => !prev),
    }),
    []
  );

  const aiModuleContext = useAiModuleContext(aiLessonHint);

  return (
    <AssistantContext.Provider value={assistantValue}>
      <CourseToolsContext.Provider value={courseToolsValue}>
        {children}

        {/* ── Global overlays ── */}

        {!isFullAssistantView && (
          <AIAssistantDrawer
            isOpen={isAIAssistantOpen}
            activeTab={aiInitialTab}
            onTabChange={setAiInitialTab}
            onClose={() => setIsAIAssistantOpen(false)}
            draftPrompt={aiDraftPrompt}
            onDraftPromptChange={setAiDraftPrompt}
            onRegisterSend={registerAssistantSend}
            moduleContext={aiModuleContext}
          />
        )}

        <FormulaSheetModal
          isOpen={isFormulaModalOpen}
          onClose={() => setIsFormulaModalOpen(false)}
        />

        <ExamBridge
          isOpen={isExamModalOpen}
          activeTab={examInitialTab}
          onTabChange={setExamInitialTab}
          onClose={() => setIsExamModalOpen(false)}
        />

        <BackupModal
          isOpen={isBackupModalOpen}
          onClose={() => setIsBackupModalOpen(false)}
        />

        <PdfBridge isOpen={isPdfOpen} onClose={() => setIsPdfOpen(false)} />

        {/* The scratchpad FAB sits exactly on the assistant composer's send
            button, so it yields on the full-page assistant */}
        {!isFullAssistantView && (
          <InteractiveScratchpad
            externalOpen={isScratchpadOpen}
            onExternalToggle={setIsScratchpadOpen}
          />
        )}

        <PWARegister />
        <OfflineIndicator />
      </CourseToolsContext.Provider>
    </AssistantContext.Provider>
  );
}

function useAiModuleContext(lessonHint?: LessonContextHint) {
  const activeModule = useContext(ActiveModuleContext);
  if (!activeModule) {
    return {
      moduleId: undefined,
      moduleTitle: 'آزمایشگاه تعاملی ریاضیات مهندسی (نقشه دوره)',
      moduleSubtitle: '',
      subtopicId: undefined,
      subtopicTitle: lessonHint?.subtopicTitle || '',
    };
  }
  return {
    moduleId: activeModule.id,
    moduleTitle: activeModule.title,
    moduleSubtitle: activeModule.subtitle,
    subtopicId: lessonHint?.subtopicId,
    subtopicTitle: lessonHint?.subtopicTitle || '',
  };
}

function ExamBridge({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
}: {
  isOpen: boolean;
  activeTab: ExamModalTab;
  onTabChange: (tab: ExamModalTab) => void;
  onClose: () => void;
}) {
  const {
    progressState,
    examHistory,
    selectQuizAnswer,
    clearQuizAnswer,
    resetQuizAnswers,
    recordExamAttempt,
    clearExamHistory,
  } = useStudyProgress();

  return (
    <ExamModal
      isOpen={isOpen}
      activeTab={activeTab}
      onTabChange={onTabChange}
      onClose={onClose}
      progressState={progressState}
      examHistory={examHistory}
      onSelectQuizAnswer={selectQuizAnswer}
      onClearQuizAnswer={clearQuizAnswer}
      onResetQuizAnswers={resetQuizAnswers}
      onRecordExamAttempt={recordExamAttempt}
      onClearExamHistory={clearExamHistory}
    />
  );
}

function PdfBridge({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const activeModule = useContext(ActiveModuleContext);

  return (
    <PdfViewerModal
      isOpen={isOpen}
      onClose={onClose}
      pageRangeLabel={activeModule?.pdfPageRange ?? ''}
    />
  );
}

/** TopBar wired to the chrome contexts; rendered by pages via <AppShell/>. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const courseTools = useCourseTools();
  const assistant = useAssistant();

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <TopBar
        onOpenFormulas={courseTools.openFormulas}
        onOpenPdf={courseTools.openPdf}
        onToggleScratchpad={courseTools.toggleScratchpad}
        onOpenAI={() => assistant.openAssistant()}
      />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}

/**
 * Site-wide footer: the AI-built disclosure, the about page and the public
 * repo link. Kept serverless and static — one row, present on every route.
 */
function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-line bg-surface print:hidden">
      {/* pb clears the fixed scratchpad FAB and mobile safe area */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-20">
        <p className="text-xs leading-5 text-ink-4">
          این آزمایشگاه به‌طور کامل با هوش مصنوعی ساخته شده است
        </p>
        <div className="flex items-center gap-4 text-xs font-medium">
          <Link
            href="/about"
            className="py-1.5 text-ink-3 transition-colors hover:text-accent-deep dark:hover:text-accent"
          >
            درباره سازنده
          </Link>
          <a
            href="https://github.com/ehsan-torabi/engineering-mathematics"
            target="_blank"
            rel="noopener noreferrer"
            className="py-1.5 text-ink-3 transition-colors hover:text-accent-deep dark:hover:text-accent"
          >
            گیت‌هاب
          </a>
        </div>
      </div>
    </footer>
  );
}
