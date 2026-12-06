/***
 * Echo Icon System - single source of truth for all icons.
 *
 * Library : @phosphor-icons/react (regular weight throughout)
 * Duotone : used only for KPI card icons for visual depth
 *
 * Size guide:
 *   Sidebar nav  : 20px
 *   Header       : 19-20px
 *   KPI cards    : 22px (duotone)
 *   Table/inline : 16px
 *   Alert/badge  : 14-16px
 */

export {
  // ── Navigation ─────────────────────────────────────
  SquaresFour       as IconDashboard,
  PhoneCall         as IconCalls,
  ShieldWarning     as IconViolations,
  Siren             as IconIncidents,
  ClipboardText     as IconPolicies,
  ChartLineUp       as IconAgentPerf,
  Scroll            as IconAudit,
  SlidersHorizontal as IconSettings,

  // ── Header ─────────────────────────────────────────
  Bell              as IconBell,
  UserCircle        as IconUserCircle,
  MagnifyingGlass   as IconSearch,
  CaretDown         as IconCaretDown,
  CaretRight        as IconCaretRight,
  X                 as IconX,
  SignOut           as IconSignOut,
  Checks            as IconCheckAll,

  // ── KPI / Dashboard ────────────────────────────────
  Phone             as IconPhone,
  CheckCircle       as IconCheckCircle,
  Warning           as IconWarning,
  ShieldWarning     as IconShieldWarning,
  ChartLine         as IconChartLine,
  Timer             as IconTimer,
  TrendUp           as IconTrendUp,

  // ── Severity ───────────────────────────────────────
  Info              as IconInfo,

  // ── Actions ────────────────────────────────────────
  Plus              as IconPlus,
  PencilSimple      as IconEdit,
  Trash             as IconDelete,
  Eye               as IconEye,
  EyeSlash          as IconEyeOff,
  ArrowClockwise    as IconRefresh,
  Funnel            as IconFilter,
  ArrowLeft         as IconArrowLeft,
  ArrowRight        as IconArrowRight,
  ArrowsClockwise   as IconSync,
  Download          as IconDownload,

  // ── Health / System ────────────────────────────────
  Heartbeat         as IconHeartbeat,
  Database          as IconDatabase,
  ShieldCheck       as IconShieldCheck,
  Cpu               as IconCpu,
  HardDrives        as IconDisk,
  CircleWavyCheck   as IconVerified,

  // ── Misc ───────────────────────────────────────────
  Lock              as IconLock,
  User              as IconUser,
  Gear              as IconGear,
  FileText          as IconFileText,
  ListChecks        as IconListChecks,
  ClockCounterClockwise as IconHistory,
  Buildings         as IconBuildings,
  FloppyDisk        as IconSave,
  CheckFat          as IconCheckFat,
} from '@phosphor-icons/react';
