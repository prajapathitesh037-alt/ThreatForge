"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Layers, X } from "lucide-react";
import type { ThreatForgeSkill } from "@/skills/types";

interface SkillsDrawerProps {
  open: boolean;
  onClose: () => void;
  skills: ThreatForgeSkill[];
}

export function SkillsDrawer({ open, onClose, skills }: SkillsDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-surface p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-accent" />
                <h2 className="text-base font-bold text-text">
                  Loaded Skills ({skills.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-border p-1.5 text-muted hover:text-text"
                aria-label="Close skills drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-muted">
              Plugins registered in <code className="font-mono text-accent">/skills/</code>{" "}
              automatically extend Decode templates, Chain visualizations, and Watch log parsers
              without modifying core module code.
            </p>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-xl border border-border bg-surface-elevated p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-accent/40 bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-accent">
                      {skill.kind}
                    </span>
                    <span className="font-mono text-[11px] text-muted">
                      v{skill.version}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-text">{skill.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {skill.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {skill.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-bg px-1.5 py-0.5 font-mono text-[10px] text-muted"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
