import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Plus, Trash2, X } from "lucide-react";
import { addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AppShell } from "@/components/life/app-shell";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useCollection, useCreate, useRemove, useUpdate } from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [
    { title: "Calendário — MP97" },
    { name: "description", content: "Organize sua rotina no calendário mensal e semanal do MP97." },
    { property: "og:title", content: "Calendário — MP97" },
    { property: "og:description", content: "Sua agenda e seus compromissos em um só lugar." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CalendarPage,
});

type Event = { id: string; title: string; day: number; start_hour: number; end_hour: number; category: string };
const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const CATEGORIES = ["Pessoal", "Profissional", "Estudos", "Saúde"];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6);
const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
const dayIndex = (date: Date) => (date.getDay() + 6) % 7;
const inputClass = "w-full rounded-md border border-input bg-surface-2 px-3 py-2.5 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring";

function CalendarPage() {
  const { data: events = [], isLoading, isError } = useCollection<Event>("events");
  const create = useCreate("events");
  const update = useUpdate("events");
  const remove = useRemove("events");
  const [selected, setSelected] = useState<Date | null>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [view, setView] = useState<"month" | "week">("month");
  const [filter, setFilter] = useState("Todos");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", day: 0, start_hour: 9, end_hour: 10, category: "Pessoal" });
  const [error, setError] = useState("");
  useEffect(() => { const now = new Date(); setSelected(now); setToday(now); }, []);

  if (!selected || !today) return <AppShell><p className="text-sm text-muted-foreground">Carregando calendário…</p></AppShell>;
  const rows = events.filter((event) => filter === "Todos" || event.category === filter);
  const eventsFor = (date: Date) => rows.filter((event) => event.day === dayIndex(date)).sort((a, b) => a.start_hour - b.start_hour);
  const agenda = eventsFor(selected);
  const days = view === "month"
    ? eachDayOfInterval({ start: startOfWeek(startOfMonth(selected), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(selected), { weekStartsOn: 1 }) })
    : eachDayOfInterval({ start: startOfWeek(selected, { weekStartsOn: 1 }), end: endOfWeek(selected, { weekStartsOn: 1 }) });
  const move = (direction: number) => setSelected(view === "month" ? addMonths(selected, direction) : addWeeks(selected, direction));
  const openEditor = (event?: Event) => {
    setEditingId(event?.id ?? null);
    setForm(event ? { title: event.title, day: event.day, start_hour: event.start_hour, end_hour: event.end_hour, category: event.category } : { title: "", day: dayIndex(selected), start_hour: 9, end_hour: 10, category: "Pessoal" });
    setError(""); setEditorOpen(true);
  };
  const save = async () => {
    if (!form.title.trim()) { setError("Preencha o título do compromisso."); return; }
    if (form.end_hour <= form.start_hour) { setError("O término deve ser depois do início."); return; }
    try {
      const values = { ...form, title: form.title.trim() };
      if (editingId) await update.mutateAsync({ id: editingId, values });
      else await create.mutateAsync(values);
      setEditorOpen(false);
    } catch { setError("Não foi possível salvar. Tente novamente."); }
  };

  return <AppShell>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div><p className="mb-2 text-xs text-muted-foreground">Seu tempo</p><h1 className="text-3xl font-semibold">Calendário</h1></div>
      <Button onClick={() => openEditor()}><Plus />Novo compromisso</Button>
    </div>
    <div className="grid min-w-0 border-y border-hairline lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-hairline bg-surface-1 px-4 py-6 lg:border-r lg:border-b-0">
        <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-semibold">Plano do dia</h2><Clock3 className="size-4 text-muted-foreground" /></div>
        <p className="mb-5 text-xs capitalize text-muted-foreground">{format(selected, "EEEE, dd 'de' MMMM", { locale: ptBR })}</p>
        <div className="mb-5 flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground"><CalendarDays className="size-4" />Agenda<span className="ml-auto">{agenda.length}</span></div>
        <div className="max-h-[290px] space-y-1 overflow-y-auto">
          {isLoading ? <p className="py-4 text-xs text-muted-foreground">Carregando compromissos…</p> : isError ? <p className="py-4 text-xs text-destructive">Não foi possível carregar sua agenda.</p> : agenda.length ? agenda.map((event) => <Button key={event.id} variant="ghost" onClick={() => openEditor(event)} className="h-auto w-full justify-start gap-3 rounded-md border-b border-hairline px-1 py-3 text-left">
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{hourLabel(event.start_hour)}</span><span className="min-w-0"><span className="block truncate text-xs">{event.title}</span><span className="block text-[10px] font-normal text-muted-foreground">{event.category}</span></span>
          </Button>) : <div className="py-3"><p className="text-sm">Dia livre</p><p className="mt-1 text-xs text-muted-foreground">Nenhum compromisso.</p></div>}
        </div>
        <div className="mt-6 hidden border-t border-hairline pt-4 lg:block"><Calendar mode="single" selected={selected} month={selected} onMonthChange={setSelected} onSelect={(date) => { if (date) setSelected(date); }} locale={ptBR} weekStartsOn={1} className="pointer-events-auto w-full bg-transparent p-0 [--cell-size:1.6rem]" /></div>
        <div className="mt-6 border-t border-hairline pt-4"><label htmlFor="calendar-category" className="mb-2 block text-xs text-muted-foreground">Categoria</label><select id="calendar-category" value={filter} onChange={(e) => setFilter(e.target.value)} className={inputClass}>{["Todos", ...CATEGORIES].map((category) => <option key={category}>{category}</option>)}</select></div>
      </aside>
      <section className="min-w-0 py-6 lg:pl-6" aria-label="Calendário de compromissos">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-3xl font-semibold tabular-nums">{format(selected, "yyyy")}</p><h2 className="mt-1 text-sm capitalize text-muted-foreground">{view === "month" ? format(selected, "MMMM", { locale: ptBR }) : `${format(days[0] ?? selected, "dd MMM", { locale: ptBR })} — ${format(days[6] ?? selected, "dd MMM", { locale: ptBR })}`}</h2></div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-hairline bg-surface-1 p-1" aria-label="Visualização"><Button size="sm" variant={view === "month" ? "secondary" : "ghost"} onClick={() => setView("month")} aria-pressed={view === "month"}>Mês</Button><Button size="sm" variant={view === "week" ? "secondary" : "ghost"} onClick={() => setView("week")} aria-pressed={view === "week"}>Semana</Button></div>
            <Button variant="outline" size="sm" onClick={() => setSelected(new Date())}>Hoje</Button>
            <Button variant="ghost" size="icon-sm" aria-label="Período anterior" title="Período anterior" onClick={() => move(-1)}><ChevronLeft /></Button><Button variant="ghost" size="icon-sm" aria-label="Próximo período" title="Próximo período" onClick={() => move(1)}><ChevronRight /></Button>
          </div>
        </div>
        <div className="overflow-x-auto pb-1">
          <div className={cn("min-w-[560px]", view === "week" && "min-w-[700px]")}>
            <div className="grid grid-cols-7 border border-hairline bg-surface-3">{DAYS.map((day) => <div key={day} className="px-3 py-3 text-center text-[11px] text-muted-foreground">{day.slice(0, 3)}</div>)}</div>
            <div className="grid grid-cols-7 border-l border-hairline">
              {days.map((date) => { const dayEvents = eventsFor(date); const current = isSameDay(date, selected); return <div key={date.toISOString()} className={cn("min-w-0 border-r border-b border-hairline px-2 py-2 transition-colors", view === "month" ? "min-h-[116px]" : "min-h-[500px]", current ? "bg-surface-3" : "bg-surface-1", !isSameMonth(date, selected) && view === "month" && "opacity-40")}>
                <Button variant="ghost" size="icon-sm" onClick={() => setSelected(date)} aria-label={format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR })} aria-pressed={current} className={cn("mb-2 h-7 w-7 text-xs tabular-nums", isSameDay(date, today) && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground")}><span>{format(date, "d")}</span></Button>
                <div className="space-y-1">{dayEvents.slice(0, view === "month" ? 2 : dayEvents.length).map((event) => <Button key={event.id} variant="ghost" onClick={() => { setSelected(date); openEditor(event); }} className="h-auto w-full min-w-0 flex-col items-start gap-0.5 rounded-sm border border-hairline bg-surface-3 px-1.5 py-1.5 text-left hover:bg-primary hover:text-primary-foreground"><span className="max-w-full truncate text-[10px] font-medium">{event.title}</span><span className="text-[9px] font-normal tabular-nums opacity-70">{hourLabel(event.start_hour)}</span></Button>)}{view === "month" && dayEvents.length > 2 ? <Button variant="ghost" className="h-6 w-full px-1 text-[10px]" onClick={() => setSelected(date)}>+{dayEvents.length - 2} mais</Button> : null}</div>
              </div>; })}
            </div>
          </div>
        </div>
        <p className="mt-4 text-[11px] text-muted-foreground">Rotina semanal · {rows.length} {rows.length === 1 ? "compromisso" : "compromissos"}</p>
      </section>
    </div>
    <Dialog open={editorOpen} onOpenChange={setEditorOpen}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>{editingId ? "Editar compromisso" : "Novo compromisso"}</DialogTitle><DialogDescription>Compromisso recorrente da sua rotina semanal.</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <label className="block space-y-2 text-xs"><span>Título</span><input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} placeholder="Nome do compromisso" /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block space-y-2 text-xs"><span>Dia da semana</span><select value={form.day} onChange={(e) => setForm({ ...form, day: Number(e.target.value) })} className={inputClass}>{DAYS.map((day, i) => <option key={day} value={i}>{day}</option>)}</select></label><label className="block space-y-2 text-xs"><span>Categoria</span><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label></div>
        <div className="grid grid-cols-2 gap-3"><label className="block space-y-2 text-xs"><span>Início</span><select value={form.start_hour} onChange={(e) => setForm({ ...form, start_hour: Number(e.target.value) })} className={inputClass}>{HOURS.map((hour) => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}</select></label><label className="block space-y-2 text-xs"><span>Término</span><select value={form.end_hour} onChange={(e) => setForm({ ...form, end_hour: Number(e.target.value) })} className={inputClass}>{HOURS.map((hour) => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}</select></label></div>
        {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
        <div className="flex items-center justify-between border-t border-hairline pt-4">{editingId ? <Button type="button" variant="ghost" size="icon" title="Excluir compromisso" aria-label="Excluir compromisso" disabled={remove.isPending} onClick={async () => { try { await remove.mutateAsync(editingId); setEditorOpen(false); } catch { setError("Não foi possível excluir."); } }}><Trash2 /></Button> : <span /> }<div className="flex gap-2"><Button type="button" variant="ghost" onClick={() => setEditorOpen(false)}><X />Cancelar</Button><Button type="submit" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Salvando…" : "Salvar"}</Button></div></div>
      </form>
    </DialogContent></Dialog>
  </AppShell>;
}
