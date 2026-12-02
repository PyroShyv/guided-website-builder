import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { moveWidget, widgetLabels, type WidgetConfig } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Lista de widgets para mostrar/ocultar, mudar o tamanho e reordenar (arrastando ou pelas setas). */
export function WidgetEditor({
  widgets,
  onChange,
}: {
  widgets: WidgetConfig[];
  onChange: (widgets: WidgetConfig[]) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const update = (index: number, changes: Partial<WidgetConfig>) =>
    onChange(widgets.map((widget, i) => (i === index ? { ...widget, ...changes } : widget)));

  return (
    <ol className="space-y-2" aria-label="Widgets da página inicial">
      {widgets.map((widget, index) => {
        const label = widgetLabels[widget.id] ?? widget.id;
        return (
          <li
            key={widget.id}
            draggable
            onDragStart={(event) => {
              setDragIndex(index);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setOverIndex(index);
            }}
            onDragLeave={() => setOverIndex((current) => (current === index ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              if (dragIndex !== null) onChange(moveWidget(widgets, dragIndex, index));
              setDragIndex(null);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            className={cn(
              "flex items-center gap-2 rounded-xl border bg-card p-2.5 transition-colors",
              overIndex === index && dragIndex !== index ? "border-primary" : "border-border",
              !widget.visible && "opacity-60",
              dragIndex === index && "opacity-40",
            )}
          >
            <GripVertical
              className="size-4 shrink-0 cursor-grab text-muted-foreground"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{label}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => update(index, { size: widget.size === "wide" ? "narrow" : "wide" })}
              aria-label={
                widget.size === "wide" ? `Deixar ${label} estreito` : `Deixar ${label} largo`
              }
              title={widget.size === "wide" ? "Largo" : "Estreito"}
            >
              {widget.size === "wide" ? <Maximize2 /> : <Minimize2 />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => onChange(moveWidget(widgets, index, index - 1))}
              disabled={index === 0}
              aria-label={`Subir ${label}`}
            >
              <ArrowUp />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={() => onChange(moveWidget(widgets, index, index + 1))}
              disabled={index === widgets.length - 1}
              aria-label={`Descer ${label}`}
            >
              <ArrowDown />
            </Button>
            <Button
              type="button"
              variant={widget.visible ? "secondary" : "outline"}
              size="sm"
              className="h-8 rounded-full"
              onClick={() => update(index, { visible: !widget.visible })}
              aria-pressed={widget.visible}
            >
              {widget.visible ? (
                <>
                  <Eye />
                  Visível
                </>
              ) : (
                <>
                  <EyeOff />
                  Oculto
                </>
              )}
            </Button>
          </li>
        );
      })}
    </ol>
  );
}
