"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { engine } from "@/audio/engine";
import { isPlugin } from "@/audio/plugin";
import type { PluginEngine } from "@/audio/pluginEngine";
import {
  DEFAULT_FX,
  DEFAULT_GRANULAR,
  FxParams,
  GranularParams,
  OscParams,
  SourceInfo,
} from "@/audio/types";
import Landing from "./Landing";
import Workspace from "./Workspace";

export default function StemcellApp() {
  const [view, setView] = useState<"landing" | "workspace">(
    isPlugin ? "workspace" : "landing"
  );
  const [source, setSource] = useState<SourceInfo | null>(null);
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [granular, setGranular] = useState<GranularParams>({
    ...DEFAULT_GRANULAR,
  });
  const [fx, setFx] = useState<FxParams>({ ...DEFAULT_FX });
  const [osc, setOsc] = useState<OscParams | null>(null);

  // Plugin: no landing page; pick up whatever the plugin is already holding,
  // and follow knob moves made by host automation.
  useEffect(() => {
    if (!isPlugin) return;
    const pe = engine as PluginEngine;
    pe.onExternalParams = (g, f) => {
      setGranular((s) => ({ ...s, ...g }));
      setFx((s) => ({ ...s, ...f }));
    };
    pe.restore().then((st) => {
      setGranular(st.granular);
      setFx(st.fx);
      setOsc(st.osc ? { ...st.osc } : null);
      setBuffer(st.buffer);
      setSource(st.buffer ? st.info : null);
    });
    return () => {
      pe.onExternalParams = null;
    };
  }, []);

  const start = useCallback(async () => {
    await engine.init();
    setView("workspace");
  }, []);

  const onGranular = useCallback(
    <K extends keyof GranularParams>(k: K, v: number) => {
      setGranular((s) => ({ ...s, [k]: v }));
      engine.setParam(k, v);
    },
    []
  );

  const onFx = useCallback(<K extends keyof FxParams>(k: K, v: number) => {
    setFx((s) => ({ ...s, [k]: v }));
    engine.setFx(k, v);
  }, []);

  const ready = useCallback((info: SourceInfo) => {
    engine.resume();
    engine.pushParams();
    if (info.kind !== "osc") engine.osc = null;
    setSource(info);
    setBuffer(engine.source);
    setOsc(engine.osc ? { ...engine.osc } : null);
  }, []);

  return (
    <AnimatePresence mode="wait">
      {view === "landing" ? (
        <motion.div
          key="landing"
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.35 }}
        >
          <Landing onStart={start} />
        </motion.div>
      ) : (
        <motion.div
          key="workspace"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Workspace
            source={source}
            buffer={buffer}
            granular={granular}
            fx={fx}
            osc={osc}
            onGranular={onGranular}
            onFx={onFx}
            onSourceLoaded={ready}
            onHome={() => {
              if (isPlugin) return;
              engine.allNotesOff();
              engine.stopPreview();
              setView("landing");
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
