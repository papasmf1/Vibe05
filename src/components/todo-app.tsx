"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  ClipboardList,
  Moon,
  PartyPopper,
  Plus,
  Sun,
  Trash2,
} from "lucide-react";

/* ── Types ── */
type Todo = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
};

type StorageData = {
  date: string;
  todos: Todo[];
};

/* ── Helpers ── */
const STORAGE_KEY = "todo-list-data";

function getTodayStr() {
  return new Date().toISOString().split("T")[0]; // "YYYY-MM-DD"
}

function loadStorage(): StorageData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StorageData) : null;
  } catch {
    return null;
  }
}

function saveStorage(todos: Todo[]) {
  const data: StorageData = { date: getTodayStr(), todos };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* ── Main component ── */
export function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [input, setInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  /* Load on mount + date-change handling */
  useEffect(() => {
    const stored = loadStorage();
    const today = getTodayStr();

    if (stored) {
      if (stored.date === today) {
        setTodos(stored.todos);
      } else {
        const incomplete = stored.todos.filter((t) => !t.completed);
        if (incomplete.length > 0) {
          const carry = window.confirm(
            `날짜가 바뀌었습니다.\n미완료 항목 ${incomplete.length}개를 오늘로 이월하시겠습니까?`
          );
          const next = carry
            ? incomplete.map((t) => ({ ...t, createdAt: new Date().toISOString() }))
            : [];
          setTodos(next);
          saveStorage(next);
        }
      }
    }

    setMounted(true);
  }, []);

  /* Persist whenever todos change (after initial load) */
  useEffect(() => {
    if (!mounted) return;
    saveStorage(todos);
  }, [todos, mounted]);

  /* ── CRUD ── */
  const addTodo = () => {
    const text = input.trim();
    if (!text) return;
    setTodos((prev) => [
      {
        id: crypto.randomUUID(),
        text,
        completed: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setInput("");
    inputRef.current?.focus();
  };

  const toggleTodo = (id: string) =>
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );

  const deleteTodo = (id: string) =>
    setTodos((prev) => prev.filter((t) => t.id !== id));

  const deleteCompleted = () =>
    setTodos((prev) => prev.filter((t) => !t.completed));

  /* ── Inline edit ── */
  const startEdit = (todo: Todo) => {
    if (todo.completed) return;
    setEditingId(todo.id);
    setEditingText(todo.text);
  };

  const commitEdit = () => {
    const text = editingText.trim();
    if (text && editingId) {
      setTodos((prev) =>
        prev.map((t) => (t.id === editingId ? { ...t, text } : t))
      );
    }
    setEditingId(null);
  };

  const cancelEdit = () => setEditingId(null);

  /* ── Dark mode ── */
  const toggleDark = () => {
    document.documentElement.classList.toggle("dark");
    setIsDark((prev) => !prev);
  };

  /* ── Derived state ── */
  const pending = todos.filter((t) => !t.completed);
  const completed = todos.filter((t) => t.completed);
  const progress =
    todos.length === 0 ? 0 : Math.round((completed.length / todos.length) * 100);
  const allDone = todos.length > 0 && completed.length === todos.length;

  const dateStr = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">

        {/* ── Header ── */}
        <div className="mb-8 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-primary">
              <ClipboardList className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">오늘의 할일</h1>
              <p className="text-sm text-muted-foreground">{dateStr}</p>
            </div>
          </div>
          <Button variant="outline" size="icon" onClick={toggleDark}>
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span className="sr-only">테마 전환</span>
          </Button>
        </div>

        {/* ── Progress Card ── */}
        <Card className="mb-4">
          <CardContent className="pb-5 pt-5">
            {allDone ? (
              <div className="flex items-center gap-2 text-sm font-medium text-primary">
                <PartyPopper className="h-4 w-4" />
                오늘 할일을 모두 완료했습니다!
              </div>
            ) : (
              <>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-sm font-medium">오늘의 진행률</span>
                  <Badge variant="secondary">
                    {completed.length} / {todos.length} 완료
                  </Badge>
                </div>
                <Progress value={progress} className="h-1.5" />
                <p className="mt-1.5 text-right text-xs text-muted-foreground">
                  {progress}%
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Input Card ── */}
        <Card className="mb-4">
          <CardContent className="pb-5 pt-5">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                placeholder="새 할일을 입력하세요..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTodo()}
                className="flex-1"
              />
              <Button onClick={addTodo} disabled={!input.trim()}>
                <Plus className="mr-1.5 h-4 w-4" />
                추가
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── Todo List Card ── */}
        <Card>
          <CardContent className="pb-5 pt-5">

            {/* Empty state */}
            {todos.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <ClipboardList className="mb-3 h-10 w-10 text-muted-foreground/40" />
                <p className="text-sm font-medium text-muted-foreground">
                  아직 할일이 없습니다
                </p>
                <p className="mt-1 text-xs text-muted-foreground/60">
                  위에서 첫 번째 할일을 추가해보세요
                </p>
              </div>
            )}

            {/* Pending */}
            {pending.length > 0 && (
              <>
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    진행 중
                  </span>
                  <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                    {pending.length}
                  </Badge>
                </div>
                <div className="space-y-0.5">
                  {pending.map((todo) => (
                    <TodoRow
                      key={todo.id}
                      todo={todo}
                      isEditing={editingId === todo.id}
                      editingText={editingText}
                      onToggle={toggleTodo}
                      onDelete={deleteTodo}
                      onDoubleClick={startEdit}
                      onEditChange={setEditingText}
                      onEditCommit={commitEdit}
                      onEditCancel={cancelEdit}
                    />
                  ))}
                </div>
              </>
            )}

            {pending.length > 0 && completed.length > 0 && (
              <Separator className="my-4" />
            )}

            {/* Completed */}
            {completed.length > 0 && (
              <>
                <div className="mb-1.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      완료
                    </span>
                    <Badge
                      variant="outline"
                      className="h-4 px-1.5 text-[10px] text-muted-foreground"
                    >
                      {completed.length}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive"
                    onClick={deleteCompleted}
                  >
                    <Trash2 className="h-3 w-3" />
                    완료 항목 삭제
                  </Button>
                </div>
                <div className="space-y-0.5">
                  {completed.map((todo) => (
                    <TodoRow
                      key={todo.id}
                      todo={todo}
                      isEditing={false}
                      editingText=""
                      onToggle={toggleTodo}
                      onDelete={deleteTodo}
                      onDoubleClick={() => {}}
                      onEditChange={() => {}}
                      onEditCommit={() => {}}
                      onEditCancel={() => {}}
                    />
                  ))}
                </div>
              </>
            )}

          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ── TodoRow ── */
type TodoRowProps = {
  todo: Todo;
  isEditing: boolean;
  editingText: string;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onDoubleClick: (todo: Todo) => void;
  onEditChange: (text: string) => void;
  onEditCommit: () => void;
  onEditCancel: () => void;
};

function TodoRow({
  todo,
  isEditing,
  editingText,
  onToggle,
  onDelete,
  onDoubleClick,
  onEditChange,
  onEditCommit,
  onEditCancel,
}: TodoRowProps) {
  return (
    <div className="group flex items-center gap-3 rounded-sm px-2 py-2 transition-colors hover:bg-muted/50">
      <Checkbox
        id={`todo-${todo.id}`}
        checked={todo.completed}
        onCheckedChange={() => onToggle(todo.id)}
      />

      {isEditing ? (
        <Input
          autoFocus
          value={editingText}
          onChange={(e) => onEditChange(e.target.value)}
          onBlur={onEditCommit}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEditCommit();
            if (e.key === "Escape") onEditCancel();
          }}
          className="h-7 flex-1 border-0 bg-transparent px-0 py-0 text-sm shadow-none focus-visible:ring-0"
        />
      ) : (
        <label
          htmlFor={`todo-${todo.id}`}
          className={`flex-1 cursor-pointer select-none text-sm ${
            todo.completed
              ? "text-muted-foreground line-through"
              : "font-medium text-foreground"
          }`}
          onDoubleClick={() => onDoubleClick(todo)}
          title={todo.completed ? "" : "더블클릭하여 편집"}
        >
          {todo.text}
        </label>
      )}

      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
        onClick={() => onDelete(todo.id)}
        aria-label="삭제"
      >
        <Trash2 className="h-3.5 w-3.5 text-destructive" />
      </Button>
    </div>
  );
}
