"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type * as LeafletNS from "leaflet";
import { Compass, Layers, LocateFixed, WifiOff } from "lucide-react";
import {
  KECAMATAN_TAPSEL,
  KIB_META,
  type DemoAsset,
  type KondisiAset,
} from "@/data/tapsel-demo-assets";
import { formatRupiahShort } from "@/lib/format";

const KONDISI_STYLE: Record<
  KondisiAset,
  { color: string; bg: string; symbol: string; ring: string }
> = {
  Baik: { color: "#10B981", bg: "#064E3B", symbol: "✓", ring: "rgba(16,185,129,0.55)" },
  "Rusak Ringan": { color: "#F59E0B", bg: "#78350F", symbol: "!", ring: "rgba(245,158,11,0.55)" },
  "Rusak Berat": { color: "#EF4444", bg: "#7F1D1D", symbol: "✕", ring: "rgba(239,68,68,0.6)" },
};

const TAPSEL_CENTER: [number, number] = [1.495, 99.24];

export function TapselLivingMap({
  assets,
  allAssets,
  selectedAsset,
  onSelectAsset,
  focusKecamatan,
  onSelectKecamatan,
  isDark,
  lowDataMode,
  timelineYear,
}: {
  assets: DemoAsset[];
  allAssets: DemoAsset[];
  selectedAsset: DemoAsset | null;
  onSelectAsset: (asset: DemoAsset) => void;
  focusKecamatan: string | null;
  onSelectKecamatan: (kec: string | null) => void;
  isDark: boolean;
  lowDataMode: boolean;
  timelineYear: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const tileLayerRef = useRef<LeafletNS.TileLayer | null>(null);
  const markerLayerRef = useRef<LeafletNS.LayerGroup | null>(null);
  const linkLayerRef = useRef<LeafletNS.LayerGroup | null>(null);
  const [zoomLevel, setZoomLevel] = useState(10);
  const [mapReady, setMapReady] = useState(false);

  // Kecamatan aggregated counts for cluster mode (zoom < 11)
  const kecamatanClusters = useMemo(() => {
    return KECAMATAN_TAPSEL.map((k) => {
      const list = assets.filter((a) => a.kecamatan === k.nama);
      const rusakBerat = list.filter((a) => a.kondisi === "Rusak Berat").length;
      const rusakRingan = list.filter((a) => a.kondisi === "Rusak Ringan").length;
      const totalNilai = list.reduce((s, a) => s + a.nilaiPerolehan, 0);
      return {
        ...k,
        count: list.length,
        rusakBerat,
        rusakRingan,
        totalNilai,
      };
    }).filter((k) => k.count > 0);
  }, [assets]);

  // Initialize Leaflet map (lazy-loaded client-side, skipped in lowDataMode)
  useEffect(() => {
    if (lowDataMode) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        setMapReady(false);
      }
      return;
    }

    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: TAPSEL_CENTER,
        zoom: 10,
        minZoom: 9,
        maxZoom: 17,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      const tileUrl = isDark
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
      tileLayerRef.current = L.tileLayer(tileUrl, { maxZoom: 18 }).addTo(map);

      markerLayerRef.current = L.layerGroup().addTo(map);
      linkLayerRef.current = L.layerGroup().addTo(map);

      map.on("zoomend", () => {
        setZoomLevel(map.getZoom());
      });

      mapRef.current = map;
      setMapReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [lowDataMode]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Swap tile layer seamlessly on Dark/Light toggle
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !mapReady || lowDataMode) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const tileUrl = isDark
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
    tileLayerRef.current = L.tileLayer(tileUrl, { maxZoom: 18 }).addTo(map);
  }, [isDark, mapReady, lowDataMode]);

  // Cinematic camera flyTo when focusing Kecamatan or selecting an Asset
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || lowDataMode) return;

    if (selectedAsset) {
      map.flyTo([selectedAsset.lat, selectedAsset.lng], 14, {
        duration: 1.15,
        easeLinearity: 0.25,
      });
    } else if (focusKecamatan) {
      const kec = KECAMATAN_TAPSEL.find((k) => k.nama === focusKecamatan);
      if (kec) {
        map.flyTo([kec.lat, kec.lng], 12, {
          duration: 1.0,
          easeLinearity: 0.25,
        });
      }
    } else {
      map.flyTo(TAPSEL_CENTER, 10, { duration: 0.9 });
    }
  }, [selectedAsset, focusKecamatan, mapReady, lowDataMode]);

  // Render Cluster vs Exploded Markers + Animated Parent-Child Connection Polylines
  useEffect(() => {
    const L = leafletRef.current;
    const mLayer = markerLayerRef.current;
    const lLayer = linkLayerRef.current;
    const map = mapRef.current;
    if (!L || !mLayer || !lLayer || !map || !mapReady || lowDataMode) return;

    mLayer.clearLayers();
    lLayer.clearLayers();

    const showClusters = zoomLevel < 11 && !focusKecamatan && !selectedAsset;

    if (showClusters) {
      kecamatanClusters.forEach((c, idx) => {
        const badgeColor =
          c.rusakBerat > 0 ? "#EF4444" : c.rusakRingan > 0 ? "#F59E0B" : "#10B981";
        const icon = L.divIcon({
          className: "tapsel-cluster-icon",
          iconSize: [48, 48],
          iconAnchor: [24, 24],
          html: `
            <div style="position:relative;width:48px;height:48px;display:flex;align-items:center;justify-content:center;animation-delay:${idx * 60}ms">
              <span class="asset-marker-ring" style="position:absolute;inset:4px;border-radius:9999px;border:2px solid ${badgeColor};animation-delay:${(idx % 5) * 280}ms"></span>
              <div style="width:38px;height:38px;border-radius:9999px;background:${isDark ? "#151821" : "#FFFFFF"};border:2.5px solid ${badgeColor};box-shadow:0 6px 18px rgba(0,0,0,0.35);display:flex;flex-direction:column;align-items:center;justify-content:center;color:${isDark ? "#F8FAFC" : "#0F172A"};font-weight:800;font-size:12px;">
                ${c.count}
              </div>
              <div style="position:absolute;top:46px;white-space:nowrap;padding:2px 7px;border-radius:999px;background:${isDark ? "rgba(15,17,21,0.88)" : "rgba(255,255,255,0.92)"};border:1px solid rgba(212,162,76,0.35);color:${isDark ? "#F5C469" : "#8B1E2D"};font-size:10px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.2);">
                ${c.nama}
              </div>
            </div>
          `,
        });

        const marker = L.marker([c.lat, c.lng], { icon });
        marker.on("click", () => {
          onSelectKecamatan(c.nama);
        });
        marker.addTo(mLayer);
      });
    } else {
      // Exploded individual pulsing asset pins with condition icon + color (WCAG AA)
      assets.forEach((asset, idx) => {
        const st = KONDISI_STYLE[asset.kondisi];
        const isSel = selectedAsset?.id === asset.id;
        const size = isSel ? 34 : 26;
        const icon = L.divIcon({
          className: "tapsel-asset-pin",
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
          html: `
            <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
              <span class="asset-marker-ring" style="position:absolute;inset:-4px;border-radius:9999px;border:2px solid ${st.ring};animation-delay:${(idx % 6) * 220}ms"></span>
              <div style="width:${size}px;height:${size}px;border-radius:9999px;background:${st.color};border:${isSel ? "3px solid #F5C469" : "2px solid #ffffff"};box-shadow:0 4px 14px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;color:#ffffff;font-weight:900;font-size:${isSel ? 13 : 11}px;transform:${isSel ? "scale(1.12)" : "scale(1)"};transition:transform 200ms;">
                ${st.symbol}
              </div>
            </div>
          `,
        });

        const marker = L.marker([asset.lat, asset.lng], { icon });
        marker.bindTooltip(
          `<div style="font-size:11px;line-height:1.35">
            <div style="font-weight:800;color:#0f172a">${asset.nama}</div>
            <div style="color:#475569">${KIB_META[asset.kib].kode} • ${asset.kecamatan} • ${asset.kondisi}</div>
            <div style="font-weight:700;color:#8B1E2D;margin-top:2px">${formatRupiahShort(asset.nilaiPerolehan)}</div>
          </div>`,
          { direction: "top", offset: [0, -12], opacity: 0.96 }
        );
        marker.on("click", () => onSelectAsset(asset));
        marker.addTo(mLayer);
      });

      // Draw animated Parent <-> Child connection lines when a parent building or child asset is active
      const activeParentId = selectedAsset?.parentId || selectedAsset?.id;
      if (activeParentId) {
        const parent = allAssets.find((a) => a.id === activeParentId);
        const children = allAssets.filter((a) => a.parentId === activeParentId);
        if (parent && children.length > 0) {
          children.forEach((child) => {
            L.polyline(
              [
                [parent.lat, parent.lng],
                [child.lat, child.lng],
              ],
              {
                color: "#F5C469",
                weight: 3,
                opacity: 0.9,
                className: "parent-child-line",
              }
            ).addTo(lLayer);
          });
        }
      }
    }
  }, [
    assets,
    allAssets,
    kecamatanClusters,
    zoomLevel,
    focusKecamatan,
    selectedAsset,
    isDark,
    mapReady,
    lowDataMode,
    onSelectAsset,
    onSelectKecamatan,
  ]);

  // Lightweight Vector SVG Map for "Mode Hemat Data" (zero map tile network requests!)
  if (lowDataMode) {
    return (
      <div
        className={`relative w-full h-full min-h-[430px] rounded-2xl border overflow-hidden p-4 flex flex-col ${
          isDark
            ? "bg-[#10131a]/90 border-amber-200/15 text-slate-100"
            : "bg-[#f8f5ef] border-rose-950/15 text-slate-900"
        }`}
      >
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold">
            <WifiOff className="w-3.5 h-3.5" /> Mode Hemat Data — Peta Vektor Ringan Tapsel
          </div>
          <span className="text-[11px] opacity-75">
            {assets.length} aset tampil s.d. {timelineYear}
          </span>
        </div>

        <svg viewBox="0 0 100 100" className="w-full flex-1 max-h-[380px]">
          {/* Stylized Tapanuli Selatan territory silhouette */}
          <path
            d="M54 6 L84 14 L88 30 L76 52 L82 78 L78 95 L54 93 L36 82 L10 66 L18 46 L38 35 L48 18 Z"
            fill={isDark ? "rgba(139, 30, 45, 0.14)" : "rgba(139, 30, 45, 0.08)"}
            stroke={isDark ? "rgba(212, 162, 76, 0.45)" : "rgba(139, 30, 45, 0.35)"}
            strokeWidth="0.6"
          />
          {KECAMATAN_TAPSEL.map((k) => {
            const list = assets.filter((a) => a.kecamatan === k.nama);
            const active = focusKecamatan === k.nama;
            const hasRb = list.some((a) => a.kondisi === "Rusak Berat");
            const hasRr = list.some((a) => a.kondisi === "Rusak Ringan");
            const dotColor = list.length === 0 ? "#64748b" : hasRb ? "#EF4444" : hasRr ? "#F59E0B" : "#10B981";
            return (
              <g
                key={k.nama}
                className="cursor-pointer"
                onClick={() => {
                  if (list.length === 1) onSelectAsset(list[0]);
                  else onSelectKecamatan(active ? null : k.nama);
                }}
              >
                <circle
                  cx={k.svgX}
                  cy={k.svgY}
                  r={active ? 3.8 : list.length > 0 ? 2.7 : 1.4}
                  fill={dotColor}
                  stroke="#fff"
                  strokeWidth="0.45"
                />
                <text
                  x={k.svgX}
                  y={k.svgY + 5.2}
                  textAnchor="middle"
                  fontSize="2.3"
                  fill={isDark ? "#e2e8f0" : "#1e293b"}
                  fontWeight={active ? "700" : "500"}
                >
                  {k.nama} {list.length > 0 ? `(${list.length})` : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[450px] lg:min-h-[540px] rounded-2xl overflow-hidden border border-amber-200/15 tapsel-map-canvas shadow-xl">
      <div ref={containerRef} className="w-full h-full min-h-[450px] lg:min-h-[540px]" />

      {/* Top-Left Floating Map Camera Breadcrumb */}
      <div className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => {
            onSelectKecamatan(null);
            mapRef.current?.flyTo(TAPSEL_CENTER, 10, { duration: 0.9 });
          }}
          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-md border inline-flex items-center gap-1.5 shadow ${
            isDark
              ? "bg-[#0f1115]/85 border-amber-300/25 text-amber-200 hover:bg-[#1a1f2b]"
              : "bg-white/90 border-rose-900/20 text-rose-950 hover:bg-white"
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-amber-400" />
          Kab. Tapanuli Selatan
        </button>

        {focusKecamatan && (
          <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#8B1E2D] text-white border border-amber-300/40 shadow">
            Kec. {focusKecamatan}
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            if (zoomLevel < 11) {
              mapRef.current?.flyTo([1.57, 99.23], 12, { duration: 0.9 });
            } else {
              onSelectKecamatan(null);
              mapRef.current?.flyTo(TAPSEL_CENTER, 10, { duration: 0.9 });
            }
          }}
          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold backdrop-blur-md border inline-flex items-center gap-1.5 shadow ${
            isDark
              ? "bg-[#0f1115]/80 border-slate-700 text-slate-200 hover:text-white"
              : "bg-white/90 border-slate-200 text-slate-700 hover:bg-white"
          }`}
        >
          {zoomLevel < 11 ? (
            <>
              <Layers className="w-3.5 h-3.5 text-emerald-400" /> Explode Titik Aset
            </>
          ) : (
            <>
              <LocateFixed className="w-3.5 h-3.5 text-amber-400" /> Tampilan Kabupaten
            </>
          )}
        </button>
      </div>

      {/* Bottom-Left Accessible Legend (Color + Icon Shape, WCAG AA) */}
      <div
        className={`absolute bottom-3 left-3 z-[400] px-3.5 py-2.5 rounded-xl backdrop-blur-md border text-[11px] flex flex-wrap items-center gap-3 shadow ${
          isDark
            ? "bg-[#0f1115]/88 border-amber-200/15 text-slate-200"
            : "bg-white/92 border-slate-200 text-slate-800"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-black inline-flex items-center justify-center">
            ✓
          </span>
          Baik
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-black inline-flex items-center justify-center">
            !
          </span>
          Rusak Ringan
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-black inline-flex items-center justify-center">
            ✕
          </span>
          Rusak Berat
        </span>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-amber-400 font-semibold border-l border-slate-600/40 pl-3">
          <span className="w-5 border-t-2 border-dashed border-amber-400" />
          Relasi Induk–Turunan
        </span>
      </div>
    </div>
  );
}
