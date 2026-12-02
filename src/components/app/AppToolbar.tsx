import type { RefObject } from "react";
import {
  ArrowUpDown,
  Ellipsis,
  Eraser,
  ListFilter,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CATEGORY_TABS,
  SORT_KEYS,
  categoryTaskCount,
  STATUS_FILTERS,
  type SortKey,
  type TaskStatusFilter,
} from "@/lib/task-list";
import { t } from "@/lib/i18n";
import type { Aria2Task, Category, GlobalStat } from "@/lib/types";
import { cn } from "@/lib/utils";

const IS_MAC = navigator.userAgent.includes("Macintosh");
const toolbarIconClass = "size-8 rounded-md text-muted-foreground";

interface AppToolbarProps {
  connected: boolean;
  busy: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
  category: Category;
  stat: GlobalStat | null;
  query: string;
  sortKey: SortKey;
  statusFilter: TaskStatusFilter;
  tasks: readonly Aria2Task[];
  onCategoryChange: (category: Category) => void;
  onQueryChange: (query: string) => void;
  onSortChange: (sortKey: SortKey) => void;
  onStatusFilterChange: (filter: TaskStatusFilter) => void;
  onPurgeStopped: () => void;
  onPauseAll: () => void;
  onResumeAll: () => void;
  onOpenPreferences: () => void;
  onAddTask: () => void;
}

export function AppToolbar({
  connected,
  busy,
  searchRef,
  category,
  stat,
  query,
  sortKey,
  statusFilter,
  tasks,
  onCategoryChange,
  onQueryChange,
  onSortChange,
  onStatusFilterChange,
  onPurgeStopped,
  onPauseAll,
  onResumeAll,
  onOpenPreferences,
  onAddTask,
}: AppToolbarProps) {
  const unavailable = !connected || busy;
  return (
    <header
      data-tauri-drag-region
      className={cn(
        "flex h-12 shrink-0 items-center gap-2 border-b bg-background px-3",
        IS_MAC && "pl-19"
      )}
    >
      <Tabs
        value={category}
        onValueChange={(value) => onCategoryChange(value as Category)}
        className="h-full shrink-0"
      >
        <TabsList
          variant="line"
          className="gap-0 p-0 group-data-horizontal/tabs:h-full"
          aria-label={t("toolbar.categories")}
        >
          {CATEGORY_TABS.map((value) => {
            const count = stat ? categoryTaskCount(stat, value) : 0;
            const label = t(`tabs.${value}`);
            return (
              <TabsTrigger
                key={value}
                value={value}
                className="h-full flex-none gap-1.5 rounded-none border-0 px-2.5 text-[13px] after:bg-blue-600 data-active:text-blue-700 group-data-horizontal/tabs:after:inset-x-2.5 group-data-horizontal/tabs:after:-bottom-px dark:after:bg-blue-400 dark:data-active:text-blue-300"
                aria-label={count > 0 ? `${label} ${count}` : label}
              >
                {label}
                {count > 0 && (
                  <span
                    aria-hidden="true"
                    className="hidden font-normal text-[11px] tabular-nums text-muted-foreground min-[900px]:inline"
                  >
                    {count}
                  </span>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
      <div data-tauri-drag-region aria-hidden="true" className="h-full min-w-2 flex-1" />
      <div className="relative w-52 min-w-28 shrink">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={searchRef}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t("toolbar.search")}
          aria-label={t("toolbar.search")}
          className={cn(
            "h-8 rounded-md border-transparent bg-muted/65 pl-8 text-[13px] shadow-none dark:border-transparent dark:bg-muted/50",
            query ? "pr-8" : "pr-2.5"
          )}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              onQueryChange("");
            }
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              onQueryChange("");
              searchRef.current?.focus();
            }}
            className="absolute top-1/2 right-1 flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t("toolbar.clearSearch")}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <div className="flex shrink-0 items-center">
        {STATUS_FILTERS[category].length > 1 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  toolbarIconClass,
                  statusFilter !== "all" && "bg-blue-500/10 text-blue-700 dark:text-blue-300"
                )}
                aria-label={t("toolbar.filterStatus")}
                title={`${t("toolbar.filterStatus")} · ${t(`filter.${statusFilter}`)}`}
              >
                <ListFilter className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuRadioGroup
                value={statusFilter}
                onValueChange={(value) => onStatusFilterChange(value as TaskStatusFilter)}
              >
                {STATUS_FILTERS[category].map((value) => (
                  <DropdownMenuRadioItem key={value} value={value} className="gap-4">
                    {t(`filter.${value}`)}
                    <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                      {value === "all" ? tasks.length : tasks.filter((task) => task.status === value).length}
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={toolbarIconClass}
              aria-label={t("toolbar.sort")}
              title={`${t("toolbar.sort")} · ${t(`sort.${sortKey}`)}`}
            >
              <ArrowUpDown className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup
              value={sortKey}
              onValueChange={(value) => onSortChange(value as SortKey)}
            >
              {SORT_KEYS.map((key) => (
                <DropdownMenuRadioItem key={key} value={key}>
                  {t(`sort.${key}`)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={toolbarIconClass}
              aria-label={t("toolbar.taskActions")}
              title={t("toolbar.taskActions")}
            >
              <Ellipsis className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              disabled={
                unavailable ||
                !stat ||
                Number(stat.numActive) + Number(stat.numWaiting) === 0
              }
              onClick={onPauseAll}
            >
              <Pause className="size-4" /> {t("toolbar.pauseAll")}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={unavailable || !stat || Number(stat.numWaiting) === 0}
              onClick={onResumeAll}
            >
              <Play className="size-4" /> {t("toolbar.resumeAll")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={unavailable || !stat || Number(stat.numStopped) === 0}
              onClick={onPurgeStopped}
            >
              <Eraser className="size-4" /> {t("toolbar.purge")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="ghost"
          size="icon"
          className={toolbarIconClass}
          onClick={onOpenPreferences}
          aria-label={t("toolbar.preferences")}
          title={t("toolbar.preferences")}
        >
          <Settings className="size-4" />
        </Button>
      </div>
      <Button
        size="sm"
        className="h-8 rounded-md bg-blue-700 px-2.5 text-white hover:bg-blue-800 dark:bg-blue-400 dark:text-slate-950 dark:hover:bg-blue-300"
        onClick={onAddTask}
      >
        <Plus className="size-4" /> {t("toolbar.addTask")}
      </Button>
    </header>
  );
}
